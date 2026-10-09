-- OPS-01: full rebuild must select the same completed-fixture universe as the
-- read models. Recreate only the two operational selectors whose definitions
-- still used the legacy FT/AET/FTP list; downstream player/team recomputers
-- were already normalized in Waves 1B.1 and 1C.
do $migration$
declare
  v_final_predicate constant text := $predicate$
(
  upper(btrim(coalesce(status, ''))) in ('FT', 'AET', 'PEN', 'FTP')
  or left(upper(btrim(coalesce(status, ''))), 2) = 'FT'
)$predicate$;
  v_all_source text;
  v_team_rebuild_source text;
begin
  select pg_get_functiondef('public.rebuild_all_stats()'::regprocedure)
  into v_all_source;

  if regexp_count(v_all_source, E'status in \\(''FT'',''AET'',''FTP''\\)') <> 1 then
    raise exception 'Unexpected rebuild_all_stats final-status predicate';
  end if;

  v_all_source := replace(
    v_all_source,
    'status in (''FT'',''AET'',''FTP'')',
    v_final_predicate
  );
  execute v_all_source;

  select pg_get_functiondef(
    'public.rebuild_team_stats_for_league_season(integer,integer)'::regprocedure
  ) into v_team_rebuild_source;

  if regexp_count(v_team_rebuild_source, E'status in \\(''FT'',''AET'',''FTP''\\)') <> 2 then
    raise exception 'Unexpected rebuild_team_stats_for_league_season final-status predicates';
  end if;

  v_team_rebuild_source := replace(
    v_team_rebuild_source,
    'status in (''FT'',''AET'',''FTP'')',
    v_final_predicate
  );
  execute v_team_rebuild_source;
end;
$migration$;
