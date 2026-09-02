-- Wave 1C: make team statistical samples use the canonical final-fixture contract
-- and align Team Overview leaders with the three-played-matches product gate.
do $migration$
declare
  v_final_predicate constant text := $predicate$
(
  upper(btrim(coalesce(f.status, ''))) in ('FT', 'AET', 'PEN', 'FTP')
  or left(upper(btrim(coalesce(f.status, ''))), 2) = 'FT'
)$predicate$;
  v_team_stats_source text;
  v_overview_source text;
begin
  select pg_get_functiondef(
    'public.recompute_team_stats_for_team(integer,integer,integer)'::regprocedure
  ) into v_team_stats_source;

  if regexp_count(v_team_stats_source, E'f\\.status in \\(''FT'',''AET'',''FTP''\\)') <> 3 then
    raise exception 'Unexpected recompute_team_stats_for_team final-status predicates';
  end if;

  v_team_stats_source := replace(
    v_team_stats_source,
    'f.status in (''FT'',''AET'',''FTP'')',
    v_final_predicate
  );
  execute v_team_stats_source;

  select pg_get_functiondef(
    'public.get_team_overview(integer,text,integer[],integer,integer,integer)'::regprocedure
  ) into v_overview_source;

  if regexp_count(v_overview_source, E'and f\\.status = ''FT''') <> 1 then
    raise exception 'Unexpected get_team_overview final-status predicate';
  end if;

  if regexp_count(v_overview_source, 'where matches_played >= 5') <> 3 then
    raise exception 'Unexpected get_team_overview leader thresholds';
  end if;

  v_overview_source := replace(
    v_overview_source,
    'and f.status = ''FT''',
    'and ' || v_final_predicate
  );
  v_overview_source := replace(
    v_overview_source,
    'where matches_played >= 5',
    'where matches_played >= 3'
  );
  execute v_overview_source;
end;
$migration$;
