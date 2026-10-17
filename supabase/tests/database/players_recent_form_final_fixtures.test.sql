begin;

select plan(5);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef('public.get_players_recent_form(integer[],integer)'::regprocedure))
  ) > 0,
  'recent player form normalizes fixture status before selecting historical rows'
);

insert into public.teams (id, name)
values
  (930001, 'Recent form test team'),
  (930002, 'Recent form test opponent');

insert into public.players (id, name, display_name, team_id)
values (930001, 'Recent form test player', 'Recent form test player', 930001);

insert into public.fixtures (id, home_team_id, away_team_id, date, status)
values
  (930100, 930001, 930002, now() - interval '10 days', 'FT'),
  (930101, 930002, 930001, now() - interval '9 days', ' AET '),
  (930102, 930001, 930002, now() - interval '8 days', 'PEN'),
  (930103, 930002, 930001, now() - interval '7 days', 'FTP'),
  (930104, 930001, 930002, now() - interval '6 days', ' FT_PEN '),
  (930105, 930002, 930001, now() + interval '5 days', 'NS'),
  (930106, 930001, 930002, now() - interval '5 days', 'NS'),
  (930107, 930002, 930001, now() - interval '4 days', 'LIVE');

insert into public.player_stats_match (
  fixture_id, player_id, player_team_id, minutes_played, fouls, fouls_drawn, tackles,
  yellow_cards, red_cards
)
values
  (930100, 930001, 930001, 90, 1, 1, 1, 0, 0),
  (930101, 930001, 930001, 90, 1, 1, 1, 0, 0),
  (930102, 930001, 930001, 90, 1, 1, 1, 0, 0),
  (930103, 930001, 930001, 90, 1, 1, 1, 0, 0),
  (930104, 930001, 930001, 90, 1, 1, 1, 0, 0),
  (930105, 930001, 930001, 90, 100, 100, 100, 1, 1),
  (930106, 930001, 930001, 90, 100, 100, 100, 1, 1),
  (930107, 930001, 930001, 90, 100, 100, 100, 1, 1);

select is(
  (
    select array_agg(fixture_id order by fixture_date asc)
    from public.get_players_recent_form(array[930001], 30)
  ),
  array[930100, 930101, 930102, 930103, 930104]::integer[],
  'FT, AET, PEN, FTP and FT_PEN are included while NS and LIVE are excluded'
);

select is(
  (
    select count(*)::integer
    from public.get_players_recent_form(array[930001], 30)
  ),
  5,
  'a future NS fixture and past NS/LIVE fixtures do not change recent form'
);

select is(
  (
    select fixture_id
    from public.get_players_recent_form(array[930001], 1)
  ),
  930104,
  'the most recent final fixture remains first even when more recent non-final fixtures exist'
);

select is(
  (
    select fouls
    from public.get_players_recent_form(array[930001], 1)
  ),
  1,
  'non-final fixture facts do not contaminate the recent-form output'
);

select * from finish();
rollback;
