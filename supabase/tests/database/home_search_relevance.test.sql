begin;

select plan(9);

select ok(
  position(
    'home_search_normalize' in
      coalesce(pg_get_indexdef(to_regclass('public.players_search_name_trgm_idx')), '')
  ) > 0,
  'Player search index uses the same normalization as the search function'
);

insert into public.teams (id, name)
values
  (994000, 'Search relevance club'),
  (994001, 'Inter');

insert into public.players (id, name, display_name, team_id)
values
  (994001, 'Exact Inter Player', 'Inter', 994000),
  (994101, 'Lautaro Acosta', 'Lautaro Acosta', 994000),
  (994102, 'Lautaro Blanco', 'Lautaro Blanco', 994000),
  (994103, 'Lautaro Cardoso', 'Lautaro Cardoso', 994000),
  (994104, 'Lautaro Diaz', 'Lautaro Diaz', 994000),
  (994105, 'Lautaro Estevez', 'Lautaro Estevez', 994000),
  (994106, 'Lautaro Fernandez', 'Lautaro Fernandez', 994000),
  (994107, 'Lautaro Gomez', 'Lautaro Gomez', 994000),
  (994108, 'Lautaro Hernandez', 'Lautaro Hernandez', 994000),
  (994109, 'Lautaro Iglesias', 'Lautaro Iglesias', 994000),
  (994110, 'Lautaro Lopez', 'Lautaro Lopez', 994000),
  (994111, 'Lautaro Martinez', 'Lautaro Martínez', 994000);

insert into public.referees (id, display_name)
values (994001, 'Inter');

select is(
  (select array_agg(type) from public.home_search_entities('Inter', 20)),
  array['team', 'player', 'referee']::text[],
  'Exact matches across teams, players and referees use a stable entity tie-breaker'
);

select is(
  (select rank from public.home_search_entities('Lautaro Martinez', 20) where id = 994111),
  1,
  'Normalized full-name match ranks as exact despite an accent'
);

select is(
  (select rank from public.home_search_entities('Martinez', 20) where id = 994111),
  2,
  'A full surname token match ranks ahead of prefix and substring matches'
);

select is(
  (select rank from public.home_search_entities('Laut', 20) where id = 994111),
  3,
  'A normalized-name prefix uses the prefix relevance class'
);

select is(
  (select rank from public.home_search_entities('Lautaro', 20) where id = 994111),
  2,
  'A relevant token match is not truncated by the former global limit of ten'
);

select is(
  (
    select array_agg(id)
    from public.home_search_entities('Lautaro', 20)
  ),
  array[
    994101, 994102, 994103, 994104, 994105, 994106,
    994107, 994108, 994109, 994110, 994111
  ]::bigint[],
  'Token ties are deterministically ordered by normalized name and id'
);

select is(
  (select count(*) from public.home_search_entities('does-not-exist', 20)),
  0::bigint,
  'A query without matches returns an empty result set'
);

select is(
  (select count(*) from public.home_search_entities('Lautaro', 100)),
  11::bigint,
  'The RPC accepts the bounded client limit above ten without becoming unbounded'
);

select * from finish();
rollback;
