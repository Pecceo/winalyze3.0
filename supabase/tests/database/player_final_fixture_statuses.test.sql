begin;

select plan(9);

select ok(
  position(
    'upper(btrim(coalesce(epf.fixture_status,'
    in lower(pg_get_functiondef(
      'public.get_player_form_matches(integer,integer,integer[],integer,integer,jsonb)'::regprocedure
    ))
  ) > 0,
  'Player Form normalizes fixture status before selecting historical fixtures'
);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef(
      'public.recompute_player_aggregates_for_player_team(integer,integer,integer,integer)'::regprocedure
    ))
  ) > 0,
  'Player Statistics aggregate normalizes fixture status at its source'
);

insert into public.leagues (id, name)
values (920001, 'Player final-status test league');

insert into public.seasons (id, league_id, name)
values (920001, 920001, 'Player final-status test season');

insert into public.teams (id, name)
values
  (920001, 'Player final-status test team'),
  (920002, 'Player final-status test opponent');

insert into public.players (id, name, display_name, team_id)
values (920001, 'Player final-status test player', 'Player final-status test player', 920001);

insert into public.fixtures (
  id, league_id, season_id, home_team_id, away_team_id, date, status, score_home, score_away
)
values
  (920100, 920001, 920001, 920001, 920002, '2026-01-01T20:00:00Z', 'FT', 1, 0),
  (920101, 920001, 920001, 920002, 920001, '2026-01-02T20:00:00Z', ' AET ', 0, 1),
  (920102, 920001, 920001, 920001, 920002, '2026-01-03T20:00:00Z', 'PEN', 1, 0),
  (920103, 920001, 920001, 920002, 920001, '2026-01-04T20:00:00Z', 'FTP', 0, 1),
  (920104, 920001, 920001, 920001, 920002, '2026-01-05T20:00:00Z', ' FT_PEN ', 1, 0),
  (920105, 920001, 920001, 920002, 920001, '2027-01-06T20:00:00Z', 'NS', 0, 0),
  (920106, 920001, 920001, 920001, 920002, '2027-01-07T20:00:00Z', 'LIVE', 0, 0);

insert into public.player_stats_match (
  fixture_id, player_id, player_team_id, minutes_played, rating, goals
)
values
  (920100, 920001, 920001, 90, 7.0, 1),
  (920101, 920001, 920001, 90, 7.0, 2),
  (920102, 920001, 920001, 90, 7.0, 3),
  (920103, 920001, 920001, 90, 7.0, 4),
  (920104, 920001, 920001, 90, 7.0, 5),
  (920105, 920001, 920001, 90, 7.0, 100),
  (920106, 920001, 920001, 90, 7.0, 200);

select is(
  (
    select array_agg(upper(btrim(status)) order by date asc)
    from public.get_player_form_matches(920001, 920001, array[920001], 920001, null, null)
  ),
  array['FT', 'AET', 'PEN', 'FTP', 'FT_PEN'],
  'Player Form includes every canonical final status and excludes NS/LIVE'
);

select is(
  (
    select array_agg(upper(btrim(status)) order by date desc)
    from public.get_player_form_matches(920001, 920001, array[920001], 920001, 3, null)
  ),
  array['FT_PEN', 'FTP', 'PEN'],
  'Player Form keeps descending historical ordering and its match limit'
);

select public.recompute_player_aggregates_for_player_team(920001, 920001, 920001, 920001);

select is(
  (
    select matches_played
    from public.player_general_stats
    where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001
  ),
  5::integer,
  'general Player Statistics include final fixtures only'
);

select is(
  (
    select total_goals
    from public.player_general_stats
    where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001
  ),
  15::integer,
  'Player Statistics retain normal match facts and do not count non-final fixture facts'
);

select is(
  (
    select array[
      (select matches_played from public.player_home_stats where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001),
      (select matches_played from public.player_away_stats where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001),
      (select matches_played from public.player_general_stats_per90 where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001),
      (select matches_played from public.player_home_stats_per90 where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001),
      (select matches_played from public.player_away_stats_per90 where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001)
    ]
  ),
  array[3, 2, 5, 3, 2]::integer[],
  'home, away, and per90 Player Statistics share the canonical final-status source filter'
);

update public.fixtures
set status = 'FT'
where id = 920105;

select public.recompute_player_aggregates_for_player_team(920001, 920001, 920001, 920001);

select is(
  (
    select matches_played
    from public.player_general_stats
    where player_id = 920001 and team_id = 920001 and league_id = 920001 and season_id = 920001
  ),
  6::integer,
  'the same future fixture contributes only after it transitions from NS to a final status'
);

select is(
  public.rebuild_player_stats_for_league_season(920001, 920001),
  1,
  'player-specific league-season rebuild discovers canonical final fixtures'
);

select * from finish();
rollback;
