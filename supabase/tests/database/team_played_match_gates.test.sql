begin;

select plan(6);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef(
      'public.recompute_team_stats_for_team(integer,integer,integer)'::regprocedure
    ))
  ) > 0,
  'Team aggregate recomputation normalizes fixture status before counting matches'
);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef(
      'public.get_team_overview(integer,text,integer[],integer,integer,integer)'::regprocedure
    ))
  ) > 0,
  'Team Overview normalizes fixture status before selecting recent historical fixtures'
);

select is(
  regexp_count(
    lower(pg_get_functiondef(
      'public.get_team_overview(integer,text,integer[],integer,integer,integer)'::regprocedure
    )),
    'where matches_played >= 3'
  ),
  3,
  'Team Overview applies the three-match threshold to goals, assists, and rating leaders'
);

insert into public.leagues (id, name)
values (930001, 'Team played-match gate league');

insert into public.seasons (id, league_id, name)
values (930001, 930001, 'Team played-match gate season');

insert into public.teams (id, name)
values
  (930001, 'Team played-match gate home'),
  (930002, 'Team played-match gate away');

insert into public.fixtures (
  id, league_id, season_id, home_team_id, away_team_id, date, status, score_home, score_away
)
values
  (930100, 930001, 930001, 930001, 930002, '2026-01-01T20:00:00Z', 'FT', 1, 0),
  (930101, 930001, 930001, 930002, 930001, '2026-01-02T20:00:00Z', ' AET ', 0, 1),
  (930102, 930001, 930001, 930001, 930002, '2026-01-03T20:00:00Z', 'PEN', 1, 0),
  (930103, 930001, 930001, 930002, 930001, '2026-01-04T20:00:00Z', 'FTP', 0, 1),
  (930104, 930001, 930001, 930001, 930002, '2026-01-05T20:00:00Z', ' FT_PEN ', 1, 0),
  (930105, 930001, 930001, 930002, 930001, '2026-01-06T20:00:00Z', 'NS', 0, 0),
  (930106, 930001, 930001, 930001, 930002, '2026-01-07T20:00:00Z', 'LIVE', 0, 0);

select public.recompute_team_stats_for_team(930001, 930001, 930001);

select is(
  (
    select matches_played
    from public.team_general_stats
    where team_id = 930001 and league_id = 930001 and season_id = 930001
  ),
  5::integer,
  'Team general statistics count FT, AET, PEN, FTP and FT_PEN, excluding NS and LIVE'
);

select is(
  (
    select array_agg(upper(btrim(item ->> 'status')) order by item ->> 'date')
    from jsonb_array_elements((
      select recent_matches
      from public.get_team_overview(930001, 'single', null, 930001, 930001, 5)
    )) as item
  ),
  array['FT', 'AET', 'PEN', 'FTP', 'FT_PEN'],
  'Team Overview recent historical matches use the same canonical final statuses'
);

update public.fixtures
set status = 'FT'
where id = 930105;

select public.recompute_team_stats_for_team(930001, 930001, 930001);

select is(
  (
    select matches_played
    from public.team_general_stats
    where team_id = 930001 and league_id = 930001 and season_id = 930001
  ),
  6::integer,
  'A non-final fixture contributes only after it transitions to a final status'
);

select * from finish();
rollback;
