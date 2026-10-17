drop index if exists public.players_search_name_trgm_idx;

create index players_search_name_trgm_idx
on public.players
using gin (
  public.home_search_normalize(coalesce(nullif(display_name, ''), name))
  public.gin_trgm_ops
);
