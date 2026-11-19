begin;

select plan(1);

select ok(
  position(
    'home_search_normalize' in
      coalesce(pg_get_indexdef(to_regclass('public.players_search_name_trgm_idx')), '')
  ) > 0,
  'Player search index uses the same normalization as the search function'
);

select * from finish();
rollback;
