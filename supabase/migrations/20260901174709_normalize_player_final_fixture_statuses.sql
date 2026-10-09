-- Keep Player Form and the six Player Statistics aggregates on the same
-- canonical final-fixture contract used by historical lineup views:
-- trim -> uppercase, FT/AET/PEN/FTP and FT* aliases are final.
--
-- Rebuild the current definitions instead of copying their large bodies, so
-- their signatures, language, volatility, owner, grants, and unrelated
-- behavior remain intact.
DO $$
declare
  v_form_source text;
  v_aggregate_source text;
  v_rebuild_source text;
  v_final_predicate text := $predicate$
(
  upper(btrim(coalesce(f.status, ''))) in ('FT', 'AET', 'PEN', 'FTP')
  or left(upper(btrim(coalesce(f.status, ''))), 2) = 'FT'
)$predicate$;
begin
  select pg_get_functiondef(
    'public.get_player_form_matches(integer,integer,integer[],integer,integer,jsonb)'::regprocedure
  ) into v_form_source;

  if position('where epf.fixture_status = ''FT''' in v_form_source) = 0 then
    raise exception 'Unexpected get_player_form_matches final-status predicate';
  end if;

  v_form_source := replace(
    v_form_source,
    'where epf.fixture_status = ''FT''',
    'where ' || replace(v_final_predicate, 'f.status', 'epf.fixture_status')
  );
  execute v_form_source;

  select pg_get_functiondef(
    'public.recompute_player_aggregates_for_player_team(integer,integer,integer,integer)'::regprocedure
  ) into v_aggregate_source;

  if regexp_count(v_aggregate_source, E'f\\.status in \\(''FT'',''AET'',''FTP''\\)') <> 3 then
    raise exception 'Unexpected recompute_player_aggregates_for_player_team final-status predicates';
  end if;

  v_aggregate_source := replace(
    v_aggregate_source,
    'f.status in (''FT'',''AET'',''FTP'')',
    v_final_predicate
  );
  execute v_aggregate_source;

  select pg_get_functiondef(
    'public.rebuild_player_stats_for_league_season(integer,integer)'::regprocedure
  ) into v_rebuild_source;

  if regexp_count(v_rebuild_source, E'f\\.status in \\(''FT'',''AET'',''FTP''\\)') <> 1 then
    raise exception 'Unexpected rebuild_player_stats_for_league_season final-status predicate';
  end if;

  v_rebuild_source := replace(
    v_rebuild_source,
    'f.status in (''FT'',''AET'',''FTP'')',
    v_final_predicate
  );
  execute v_rebuild_source;
end;
$$;
