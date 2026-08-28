-- Validate public PL/pgSQL routines after deriving their function-local
-- temporary-table shapes. `supabase db lint` invokes plpgsql_check without
-- these pragmas and therefore reports false missing-relation errors for valid
-- CREATE TEMP TABLE ...; subsequent-use patterns.
--
-- This is not an allowlist: every public PL/pgSQL routine (including attached
-- triggers) is still checked, and any error aborts the command. Runtime pgTAP
-- coverage for the temporary-table routines lives in database_function_contracts.test.sql.

do $lint$
declare
  diagnostics text;
begin
  perform set_config('search_path', 'extensions, public, pg_catalog', true);

  select string_agg(
    format(
      '%s:%s:%s: %s',
      finding.functionid::regprocedure,
      finding.lineno,
      finding.sqlstate,
      finding.message
    ),
    E'\n'
    order by finding.functionid::regprocedure::text, finding.lineno
  )
  into diagnostics
  from pg_catalog.pg_proc routine
  join pg_catalog.pg_namespace namespace
    on namespace.oid = routine.pronamespace
  join pg_catalog.pg_language language
    on language.oid = routine.prolang
  left join pg_catalog.pg_trigger trigger
    on trigger.tgfoid = routine.oid
   and not trigger.tgisinternal
  cross join lateral plpgsql_check_function_tb(
    routine.oid,
    coalesce(trigger.tgrelid, 0),
    oldtable => trigger.tgoldtable,
    newtable => trigger.tgnewtable,
    fatal_errors => false,
    pragmas => array(
      select plpgsql_make_pragma(
        routine.oid,
        coalesce(trigger.tgrelid, 0),
        fatal_errors => false
      )
    )
  ) as finding
  where namespace.nspname = 'public'
    and language.lanname = 'plpgsql'
    and (
      routine.prorettype <> 'trigger'::regtype
      or trigger.tgfoid is not null
    )
    and finding.level = 'error';

  if diagnostics is not null then
    raise exception using
      message = 'plpgsql_check found database routine errors',
      detail = diagnostics;
  end if;
end;
$lint$;
