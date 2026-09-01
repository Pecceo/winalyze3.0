begin;

select plan(5);

select ok(
  position(
    'upper(btrim(coalesce(f.status,'
    in lower(pg_get_functiondef(
      'public.get_team_ideal_formation(integer,text,integer[],integer,integer,jsonb)'::regprocedure
    ))
  ) > 0,
  'team ideal formation normalizes fixture status before building its historical sample'
);

select ok(
  position(
    'in (''ft'', ''aet'', ''pen'', ''ftp'')'
    in lower(pg_get_functiondef(
      'public.get_team_ideal_formation(integer,text,integer[],integer,integer,jsonb)'::regprocedure
    ))
  ) > 0
  and position(
    'like ''ft%'''
    in lower(pg_get_functiondef(
      'public.get_team_ideal_formation(integer,text,integer[],integer,integer,jsonb)'::regprocedure
    ))
  ) > 0,
  'team ideal formation accepts the canonical final fixture statuses and FT variants'
);

insert into public.teams (id, name)
values
  (910001, 'Final fixture contract home'),
  (910002, 'Final fixture contract away');

insert into public.type (id, name)
values (11, 'Starting lineup')
on conflict (id) do nothing;

insert into public.players (id, name, display_name, team_id)
select
  910000 + player_number,
  'Final player ' || player_number,
  'Final player ' || player_number,
  910001
from generate_series(1, 11) as player_number
union all
select
  910100 + player_number,
  'Future player ' || player_number,
  'Future player ' || player_number,
  910001
from generate_series(1, 11) as player_number;

insert into public.fixtures (id, home_team_id, away_team_id, date, status)
values
  (910100, 910001, 910002, '2026-01-01T20:00:00Z', 'FT'),
  (910101, 910001, 910002, '2026-01-02T20:00:00Z', 'AET'),
  (910102, 910001, 910002, '2026-01-03T20:00:00Z', 'PEN'),
  (910103, 910001, 910002, '2026-01-04T20:00:00Z', 'FTP'),
  (910104, 910001, 910002, '2026-01-05T20:00:00Z', 'FT_PEN'),
  (910105, 910001, 910002, '2027-01-06T20:00:00Z', 'NS'),
  (910106, 910001, 910002, '2027-01-07T20:00:00Z', 'LIVE');

with fixture_rows(fixture_id, status) as (
  values
    (910100, 'FT'),
    (910101, 'AET'),
    (910102, 'PEN'),
    (910103, 'FTP'),
    (910104, 'FT_PEN'),
    (910105, 'NS'),
    (910106, 'LIVE')
), positions(player_number, formation_field) as (
  values
    (1, '1:1'),
    (2, '2:1'), (3, '2:2'), (4, '2:3'), (5, '2:4'),
    (6, '3:1'), (7, '3:2'), (8, '3:3'),
    (9, '4:1'), (10, '4:2'), (11, '4:3')
)
insert into public.lineups (fixture_id, player_id, team_id, formation_field, type_id)
select
  fr.fixture_id,
  case
    when fr.status in ('FT', 'AET', 'PEN', 'FTP', 'FT_PEN') then 910000 + p.player_number
    else 910100 + p.player_number
  end,
  910001,
  p.formation_field,
  11
from fixture_rows fr
cross join positions p;

select is(
  (
    select sample_matches
    from public.get_team_ideal_formation(910001)
  ),
  5,
  'FT, AET, PEN, FTP and FT_PEN contribute while NS and LIVE do not'
);

select is(
  (
    select formation
    from public.get_team_ideal_formation(910001)
  ),
  '4-3-3',
  'future lineups do not alter the ideal formation selected from final fixtures'
);

update public.fixtures
set status = 'FT'
where id = 910105;

select is(
  (
    select sample_matches
    from public.get_team_ideal_formation(910001)
  ),
  6,
  'the same lineup becomes eligible when its fixture transitions from NS to FT'
);

select * from finish();
rollback;
