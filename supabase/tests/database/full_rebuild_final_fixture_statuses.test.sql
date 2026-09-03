begin;

select plan(21);

select ok(
  position(
    'upper(btrim(coalesce(status,'
    in lower(pg_get_functiondef('public.rebuild_all_stats()'::regprocedure))
  ) > 0,
  'full rebuild normalizes fixture status before selecting league-season contexts'
);

select ok(
  position(
    'upper(btrim(coalesce(status,'
    in lower(pg_get_functiondef(
      'public.rebuild_team_stats_for_league_season(integer,integer)'::regprocedure
    ))
  ) > 0,
  'team league-season rebuild normalizes fixture status before discovering teams'
);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef(
      'public.rebuild_player_stats_for_league_season(integer,integer)'::regprocedure
    ))
  ) > 0,
  'player league-season rebuild remains aligned downstream'
);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef(
      'public.recompute_team_stats_for_team(integer,integer,integer)'::regprocedure
    ))
  ) > 0,
  'team aggregate recomputation remains aligned downstream'
);

select ok(
  position(
    'perform public.rebuild_all_stats()'
    in lower(pg_get_functiondef('public.refresh_player_per90_stats()'::regprocedure))
  ) > 0,
  'Per90 refresh continues to delegate to the aligned full rebuild'
);

select is(
  pg_get_function_result('public.rebuild_all_stats()'::regprocedure),
  'text',
  'full rebuild preserves its return type'
);

select is(
  pg_get_function_result(
    'public.rebuild_team_stats_for_league_season(integer,integer)'::regprocedure
  ),
  'integer',
  'team league-season rebuild preserves its return type'
);

select is(
  (
    select r.rolname
    from pg_proc p
    join pg_roles r on r.oid = p.proowner
    where p.oid = 'public.rebuild_all_stats()'::regprocedure
  ),
  'postgres',
  'full rebuild preserves its owner'
);

select ok(
  (
    select not prosecdef
    from pg_proc
    where oid = 'public.rebuild_all_stats()'::regprocedure
  ),
  'full rebuild preserves SECURITY INVOKER mode'
);

select is(
  (
    select count(*)::integer
    from unnest(array['anon', 'authenticated', 'service_role']) role_name
    where has_function_privilege(
      role_name,
      'public.rebuild_all_stats()'::regprocedure,
      'EXECUTE'
    )
  ),
  3,
  'full rebuild preserves its existing execute grants'
);

insert into public.leagues (id, name)
values
  (940001, 'OPS rebuild primary league'),
  (940002, 'OPS rebuild penalty-only league');

insert into public.seasons (id, league_id, name)
values
  (940001, 940001, 'OPS rebuild primary season'),
  (940002, 940002, 'OPS rebuild penalty-only season');

insert into public.teams (id, name)
values
  (940001, 'OPS rebuild primary home'),
  (940002, 'OPS rebuild primary away'),
  (940003, 'OPS rebuild penalty home'),
  (940004, 'OPS rebuild penalty away');

insert into public.players (id, name, display_name, team_id)
values
  (940001, 'OPS rebuild primary player', 'OPS rebuild primary player', 940001),
  (940002, 'OPS rebuild penalty player', 'OPS rebuild penalty player', 940003);

insert into public.fixtures (
  id, league_id, season_id, home_team_id, away_team_id, date, status, score_home, score_away
)
values
  (940100, 940001, 940001, 940001, 940002, '2026-01-01T20:00:00Z', ' ft ', 1, 0),
  (940101, 940001, 940001, 940002, 940001, '2026-01-02T20:00:00Z', ' AET ', 0, 1),
  (940102, 940001, 940001, 940001, 940002, '2026-01-03T20:00:00Z', 'pen', 1, 0),
  (940103, 940001, 940001, 940002, 940001, '2026-01-04T20:00:00Z', 'FTP', 0, 1),
  (940104, 940001, 940001, 940001, 940002, '2026-01-05T20:00:00Z', ' ft_pen ', 1, 0),
  (940105, 940001, 940001, 940002, 940001, '2026-01-06T20:00:00Z', ' NS ', 0, 0),
  (940106, 940001, 940001, 940001, 940002, '2026-01-07T20:00:00Z', 'LIVE', 0, 0),
  (940200, 940002, 940002, 940003, 940004, '2026-02-01T20:00:00Z', 'PEN', 1, 0),
  (940201, 940002, 940002, 940004, 940003, '2026-02-02T20:00:00Z', ' FT_PEN ', 0, 1),
  (940202, 940002, 940002, 940003, 940004, '2026-02-03T20:00:00Z', 'NS', 0, 0),
  (940203, 940002, 940002, 940004, 940003, '2026-02-04T20:00:00Z', 'LIVE', 0, 0);

insert into public.player_stats_match (
  fixture_id, player_id, player_team_id, minutes_played, rating, goals
)
values
  (940100, 940001, 940001, 90, 7.0, 1),
  (940101, 940001, 940001, 90, 7.0, 2),
  (940102, 940001, 940001, 90, 7.0, 3),
  (940103, 940001, 940001, 90, 7.0, 4),
  (940104, 940001, 940001, 90, 7.0, 5),
  (940105, 940001, 940001, 90, 7.0, 100),
  (940106, 940001, 940001, 90, 7.0, 200),
  (940200, 940002, 940003, 90, 7.0, 7),
  (940201, 940002, 940003, 90, 7.0, 8),
  (940202, 940002, 940003, 90, 7.0, 100),
  (940203, 940002, 940003, 90, 7.0, 200);

select public.recompute_player_aggregates_for_player_team(940001, 940001, 940001, 940001);
select public.recompute_team_stats_for_team(940001, 940001, 940001);

create temp table ops_runtime_snapshot as
select
  (
    select matches_played
    from public.player_general_stats
    where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
  ) as player_matches,
  (
    select total_goals
    from public.player_general_stats
    where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
  ) as player_goals,
  (
    select matches_played
    from public.team_general_stats
    where team_id = 940001 and league_id = 940001 and season_id = 940001
  ) as team_matches;

delete from public.player_general_stats
where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001;

delete from public.team_general_stats
where team_id = 940001 and league_id = 940001 and season_id = 940001;

select is(
  public.rebuild_all_stats(),
  'contexts=2 team_rebuilds=4 player_rebuilds=2',
  'full rebuild discovers a penalty-only context and both teams in each canonical-final context'
);

select is(
  (
    select matches_played
    from public.player_general_stats
    where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
  ),
  (select player_matches from ops_runtime_snapshot),
  'full rebuild and runtime player aggregate use the same final-fixture sample'
);

select is(
  (
    select total_goals
    from public.player_general_stats
    where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
  ),
  (select player_goals from ops_runtime_snapshot),
  'full rebuild retains normal match facts while excluding NS and LIVE facts'
);

select is(
  (
    select matches_played
    from public.team_general_stats
    where team_id = 940001 and league_id = 940001 and season_id = 940001
  ),
  (select team_matches from ops_runtime_snapshot),
  'full rebuild and runtime team aggregate use the same final-fixture sample'
);

select is(
  (
    select array[matches_played, total_goals]
    from public.player_general_stats
    where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
  ),
  array[5, 15]::integer[],
  'FT, AET, PEN, FTP and FT_PEN variants are included while NS and LIVE are excluded'
);

select is(
  (
    select array[matches_played, total_goals]
    from public.player_general_stats
    where player_id = 940002 and team_id = 940003 and league_id = 940002 and season_id = 940002
  ),
  array[2, 15]::integer[],
  'PEN and FT_PEN make an otherwise penalty-only league-season eligible for player rebuild'
);

select is(
  (
    select matches_played
    from public.team_general_stats
    where team_id = 940003 and league_id = 940002 and season_id = 940002
  ),
  2::integer,
  'PEN and FT_PEN make an otherwise penalty-only league-season eligible for team rebuild'
);

create temp table ops_first_rebuild_snapshot as
select jsonb_build_object(
  'primaryPlayer', (
    select jsonb_build_object('matches', matches_played, 'goals', total_goals)
    from public.player_general_stats
    where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
  ),
  'penaltyPlayer', (
    select jsonb_build_object('matches', matches_played, 'goals', total_goals)
    from public.player_general_stats
    where player_id = 940002 and team_id = 940003 and league_id = 940002 and season_id = 940002
  ),
  'primaryTeam', (
    select matches_played
    from public.team_general_stats
    where team_id = 940001 and league_id = 940001 and season_id = 940001
  ),
  'penaltyTeam', (
    select matches_played
    from public.team_general_stats
    where team_id = 940003 and league_id = 940002 and season_id = 940002
  )
) as snapshot;

select is(
  public.rebuild_all_stats(),
  'contexts=2 team_rebuilds=4 player_rebuilds=2',
  'a second full rebuild reaches the same canonical-final contexts'
);

select is(
  (
    select jsonb_build_object(
      'primaryPlayer', (
        select jsonb_build_object('matches', matches_played, 'goals', total_goals)
        from public.player_general_stats
        where player_id = 940001 and team_id = 940001 and league_id = 940001 and season_id = 940001
      ),
      'penaltyPlayer', (
        select jsonb_build_object('matches', matches_played, 'goals', total_goals)
        from public.player_general_stats
        where player_id = 940002 and team_id = 940003 and league_id = 940002 and season_id = 940002
      ),
      'primaryTeam', (
        select matches_played
        from public.team_general_stats
        where team_id = 940001 and league_id = 940001 and season_id = 940001
      ),
      'penaltyTeam', (
        select matches_played
        from public.team_general_stats
        where team_id = 940003 and league_id = 940002 and season_id = 940002
      )
    )
  ),
  (select snapshot from ops_first_rebuild_snapshot),
  'a second full rebuild is operationally idempotent for aggregate facts'
);

delete from public.player_general_stats
where player_id = 940002 and team_id = 940003 and league_id = 940002 and season_id = 940002;

select is(
  (
    select count(*)::integer
    from public.player_general_stats
    where player_id = 940002 and team_id = 940003 and league_id = 940002 and season_id = 940002
  ),
  0,
  'test setup removes the penalty-only aggregate before Per90 refresh'
);

select public.refresh_player_per90_stats();

select is(
  (
    select matches_played
    from public.player_general_stats
    where player_id = 940002 and team_id = 940003 and league_id = 940002 and season_id = 940002
  ),
  2::integer,
  'Per90 refresh reaches the aligned full rebuild and restores PEN/FT_PEN aggregate facts'
);

select * from finish();

rollback;
