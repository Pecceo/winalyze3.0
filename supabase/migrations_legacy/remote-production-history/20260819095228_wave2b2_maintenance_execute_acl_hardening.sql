-- WAVE 2B.2 — MAINTENANCE EXECUTE CLOSURE
-- STAGING VALIDATED ONLY
-- DO NOT RUN ON PRODUCTION WITHOUT EXPLICIT AUTHORIZATION
--
-- ---------------------------------------------------------------------------
-- 11 CHANGE ID. Nessun altro bersaglio.
--
--   W2B2-01..10  10 routine di manutenzione:
--                REVOKE EXECUTE FROM PUBLIC, anon, authenticated
--                service_role e postgres INVARIATI
--
--   W2B2-11      get_player_synopsis_summary(...,jsonb) — il solo overload 6-arg:
--                REVOKE EXECUTE FROM PUBLIC
--                anon, authenticated, service_role, postgres INVARIATI
--
-- FUORI SCOPE, INTENZIONALMENTE NON TOCCATI:
--   * get_match_overview_rollout()                      -> FROZEN
--   * get_player_synopsis_summary(...) 5-arg            -> FROZEN (DROP candidate,
--     fase functional/API separata; il bug 42725 deve restare PRE e POST)
--   * ACL di tabella (i grant arwd di anon/authenticated su
--     prediction_calibration_runs/_buckets, prediction_ai, prediction_ai_sniper,
--     market_whitelist restano) -> wave TABLE ACL separata
--   * default FUNCTION privileges                       -> Wave 2C
--   * search_path                                       -> Wave 2D
--   * minimizzazione di service_role                    -> wave separata
--
-- VINCOLI DI FORMA (verificati dal linter della fase):
--   0 ON ALL FUNCTIONS   0 ALTER DEFAULT PRIVILEGES   0 DROP/CREATE FUNCTION
--   0 ALTER FUNCTION     0 SET search_path            0 ACL di tabella/vista
--   0 RLS/policy         0 DML                        0 discovery dinamica
-- ---------------------------------------------------------------------------

begin;

-- ===========================================================================
-- PRECONDIZIONI — le 11 routine devono esistere per FULL SIGNATURE.
-- Discovery: ASSERTION ONLY. Lo scope della mutazione resta statico.
-- ===========================================================================
do $$
declare
  v_missing text;
begin
  select string_agg(s, ', ') into v_missing
  from unnest(array[
    'public.fn_ai_hourly_maintenance()',
    'public.fn_ai_stats_daily_maintenance()',
    'public.refresh_ai_stats_league_averages()',
    'public.refresh_ai_stats_shot_zone_caches()',
    'public.rebuild_prediction_calibration_buckets_for_model_v3(text,integer,numeric,integer,integer,boolean,integer,integer)',
    'public.fn_retire_stale_prediction_ai(integer)',
    'public.fn_rebuild_calibration_run(text,integer,integer,numeric)',
    'public.fn_activate_calibration_run(bigint)',
    'public.fn_eval_calibration_run(bigint,integer,text)',
    'public.fn_ai_market_report(integer,text)',
    'public.get_player_synopsis_summary(integer,text,integer[],integer,integer,jsonb)'
  ]) s
  where to_regprocedure(s) is null;

  if v_missing is not null then
    raise exception 'WAVE2B2 PRECHECK: routine mancanti per full signature: %', v_missing;
  end if;
end $$;

-- Le 10 di manutenzione devono essere SECURITY INVOKER: se una fosse DEFINER
-- la valutazione del rischio andrebbe rifatta prima di toccarne l'ACL.
do $$
declare v_bad text;
begin
  select string_agg(p.proname, ', ') into v_bad
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prosecdef
    and p.oid in (
      'public.fn_ai_hourly_maintenance()'::regprocedure,
      'public.fn_ai_stats_daily_maintenance()'::regprocedure,
      'public.refresh_ai_stats_league_averages()'::regprocedure,
      'public.refresh_ai_stats_shot_zone_caches()'::regprocedure,
      'public.rebuild_prediction_calibration_buckets_for_model_v3(text,integer,numeric,integer,integer,boolean,integer,integer)'::regprocedure,
      'public.fn_retire_stale_prediction_ai(integer)'::regprocedure,
      'public.fn_rebuild_calibration_run(text,integer,integer,numeric)'::regprocedure,
      'public.fn_activate_calibration_run(bigint)'::regprocedure,
      'public.fn_eval_calibration_run(bigint,integer,text)'::regprocedure,
      'public.fn_ai_market_report(integer,text)'::regprocedure);
  if v_bad is not null then
    raise exception 'WAVE2B2 PRECHECK: attese INVOKER, trovate DEFINER: %', v_bad;
  end if;
end $$;

-- ===========================================================================
-- W2B2-01..10 — MAINTENANCE EXECUTE CLOSURE
-- REVOKE esplicito da PUBLIC, anon, authenticated. service_role/postgres NO.
-- ===========================================================================
revoke execute on function public.fn_ai_hourly_maintenance()
  from public, anon, authenticated;

revoke execute on function public.fn_ai_stats_daily_maintenance()
  from public, anon, authenticated;

revoke execute on function public.refresh_ai_stats_league_averages()
  from public, anon, authenticated;

revoke execute on function public.refresh_ai_stats_shot_zone_caches()
  from public, anon, authenticated;

revoke execute on function public.rebuild_prediction_calibration_buckets_for_model_v3(
    text, integer, numeric, integer, integer, boolean, integer, integer)
  from public, anon, authenticated;

revoke execute on function public.fn_retire_stale_prediction_ai(integer)
  from public, anon, authenticated;

revoke execute on function public.fn_rebuild_calibration_run(text, integer, integer, numeric)
  from public, anon, authenticated;

revoke execute on function public.fn_activate_calibration_run(bigint)
  from public, anon, authenticated;

revoke execute on function public.fn_eval_calibration_run(bigint, integer, text)
  from public, anon, authenticated;

revoke execute on function public.fn_ai_market_report(integer, text)
  from public, anon, authenticated;

-- ===========================================================================
-- W2B2-11 — SYNOPSIS 6-ARG: SOLO IL GRANT GENERICO PUBLIC
-- anon e authenticated hanno grant ESPLICITI e restano intatti: il contract
-- client (incluso il percorso pre-login) non deve rompersi.
-- ===========================================================================
revoke execute on function public.get_player_synopsis_summary(
    integer, text, integer[], integer, integer, jsonb)
  from public;

-- ===========================================================================
-- POSTCONDIZIONI IN-TRANSACTION: sollevano eccezione, non stampano soltanto.
-- ===========================================================================
do $$
declare
  r record;
  v_err text := '';
begin
  -- 1. le 10 di manutenzione: client chiusi, backend preservato
  for r in
    select s, to_regprocedure(s) as oid
    from unnest(array[
      'public.fn_ai_hourly_maintenance()',
      'public.fn_ai_stats_daily_maintenance()',
      'public.refresh_ai_stats_league_averages()',
      'public.refresh_ai_stats_shot_zone_caches()',
      'public.rebuild_prediction_calibration_buckets_for_model_v3(text,integer,numeric,integer,integer,boolean,integer,integer)',
      'public.fn_retire_stale_prediction_ai(integer)',
      'public.fn_rebuild_calibration_run(text,integer,integer,numeric)',
      'public.fn_activate_calibration_run(bigint)',
      'public.fn_eval_calibration_run(bigint,integer,text)',
      'public.fn_ai_market_report(integer,text)'
    ]) s
  loop
    if has_function_privilege('public',       r.oid, 'EXECUTE')
    or has_function_privilege('anon',         r.oid, 'EXECUTE')
    or has_function_privilege('authenticated',r.oid, 'EXECUTE') then
      v_err := v_err || format(' [%s: EXECUTE client ancora presente]', r.s);
    end if;
    if not has_function_privilege('service_role', r.oid, 'EXECUTE') then
      v_err := v_err || format(' [%s: service_role PERSO]', r.s);
    end if;
    if not has_function_privilege('postgres', r.oid, 'EXECUTE') then
      v_err := v_err || format(' [%s: postgres PERSO]', r.s);
    end if;
  end loop;

  -- 2. synopsis 6-arg: PUBLIC via, ruoli espliciti intatti
  if has_function_privilege('public',
       'public.get_player_synopsis_summary(integer,text,integer[],integer,integer,jsonb)'::regprocedure, 'EXECUTE') then
    v_err := v_err || ' [synopsis 6-arg: PUBLIC ancora presente]';
  end if;
  if not (has_function_privilege('anon',
            'public.get_player_synopsis_summary(integer,text,integer[],integer,integer,jsonb)'::regprocedure, 'EXECUTE')
      and has_function_privilege('authenticated',
            'public.get_player_synopsis_summary(integer,text,integer[],integer,integer,jsonb)'::regprocedure, 'EXECUTE')
      and has_function_privilege('service_role',
            'public.get_player_synopsis_summary(integer,text,integer[],integer,integer,jsonb)'::regprocedure, 'EXECUTE')
      and has_function_privilege('postgres',
            'public.get_player_synopsis_summary(integer,text,integer[],integer,integer,jsonb)'::regprocedure, 'EXECUTE')) then
    v_err := v_err || ' [synopsis 6-arg: contract client/backend DANNEGGIATO]';
  end if;

  -- 3. FROZEN: il 5-arg non deve essere stato toccato (PUBLIC ancora presente)
  if not has_function_privilege('public',
       'public.get_player_synopsis_summary(integer,text,integer[],integer,integer)'::regprocedure, 'EXECUTE') then
    v_err := v_err || ' [synopsis 5-arg: NON doveva essere toccato]';
  end if;

  -- 4. FROZEN: rollout invariato
  if not (has_function_privilege('anon',          'public.get_match_overview_rollout()'::regprocedure, 'EXECUTE')
      and has_function_privilege('authenticated', 'public.get_match_overview_rollout()'::regprocedure, 'EXECUTE')
      and not has_function_privilege('service_role','public.get_match_overview_rollout()'::regprocedure, 'EXECUTE')) then
    v_err := v_err || ' [rollout: contract alterato]';
  end if;

  if v_err <> '' then
    raise exception 'WAVE2B2 POSTCHECK FALLITO:%', v_err;
  end if;
end $$;

commit;;
