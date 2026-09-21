-- Team ideal formation is a historical read model. Preserve the existing
-- algorithm and apply the same final-fixture predicate used by the shared TS
-- contract before any lineup can enter its sample.
DO $$
declare
  function_definition text;
  target_function regprocedure :=
    'public.get_team_ideal_formation(integer,text,integer[],integer,integer,jsonb)'::regprocedure;
  source_join constant text := E'left join public.fixtures f\n      on f.id = l.fixture_id';
  final_fixture_join constant text := E'join public.fixtures f\n      on f.id = l.fixture_id\n      and (\n        upper(btrim(coalesce(f.status, \'\'))) in (\'FT\', \'AET\', \'PEN\', \'FTP\')\n        or upper(btrim(coalesce(f.status, \'\'))) like \'FT%\'\n      )';
begin
  select pg_get_functiondef(target_function)
  into function_definition;

  if position(source_join in function_definition) = 0 then
    raise exception
      'Cannot apply final-fixture filter: expected get_team_ideal_formation source join was not found';
  end if;

  function_definition := replace(function_definition, source_join, final_fixture_join);
  execute function_definition;
end;
$$;
