ALTER TABLE public.fixtures
  ADD COLUMN IF NOT EXISTS stage_id integer,
  ADD COLUMN IF NOT EXISTS round_id integer;

CREATE OR REPLACE FUNCTION public.upsert_fixtures_batch(p_rows jsonb)
RETURNS integer
LANGUAGE plpgsql
SET search_path TO 'public', 'compare_v2', 'pg_temp'
AS $function$
declare
  v_count integer;
  v_fixture_id integer;
  v_scores jsonb;
begin
  with src as (
    select * from jsonb_to_recordset(p_rows) as x(
      id integer, league_id integer, season_id integer,
      home_team_id integer, away_team_id integer,
      status text, round text,
      score_home integer, score_away integer, ht_home integer, ht_away integer,
      date timestamptz, referee_id integer, type_id integer, name_round text,
      score_snapshot jsonb,
      stage_id integer, round_id integer
    )
  ), upserted as (
    insert into public.fixtures (
      id, league_id, season_id, home_team_id, away_team_id,
      status, round, score_home, score_away, ht_home, ht_away,
      date, referee_id, type_id, name_round, stage_id, round_id
    )
    select
      id, league_id, season_id, home_team_id, away_team_id,
      status, round, score_home, score_away, ht_home, ht_away,
      date, referee_id, type_id, name_round, stage_id, round_id
    from src
    where id is not null
    on conflict (id) do update set
      league_id = excluded.league_id,
      season_id = excluded.season_id,
      home_team_id = excluded.home_team_id,
      away_team_id = excluded.away_team_id,
      status = excluded.status,
      round = excluded.round,
      score_home = excluded.score_home,
      score_away = excluded.score_away,
      ht_home = excluded.ht_home,
      ht_away = excluded.ht_away,
      date = excluded.date,
      referee_id = excluded.referee_id,
      type_id = excluded.type_id,
      name_round = excluded.name_round,
      stage_id = excluded.stage_id,
      round_id = excluded.round_id
    returning id
  )
  select count(*) into v_count from upserted;

  -- Preserve the existing compare_v2 result-capture behavior.
  for v_fixture_id in
    select (x->>'id')::integer
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) x
    where coalesce(x->>'id', '') ~ '^[0-9]+$'
  loop
    select x->'score_snapshot' into v_scores
    from jsonb_array_elements(coalesce(p_rows, '[]'::jsonb)) x
    where (x->>'id')::integer = v_fixture_id
    limit 1;
    if v_scores is not null then
      perform compare_v2.capture_fixture_result_from_score_snapshot(v_fixture_id, v_scores);
    end if;
  end loop;

  return coalesce(v_count, 0);
end;
$function$;
