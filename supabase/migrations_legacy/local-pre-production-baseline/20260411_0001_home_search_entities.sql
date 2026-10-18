create extension if not exists pg_trgm;
create extension if not exists unaccent;

create or replace function public.home_search_normalize(value text)
returns text
language sql
immutable
parallel safe
as $$
  select nullif(
    regexp_replace(
      lower(trim(public.unaccent('public.unaccent', coalesce(value, '')))),
      '[^[:alnum:]]+',
      ' ',
      'g'
    ),
    ''
  );
$$;

drop index if exists teams_name_trgm_idx;
drop index if exists players_display_name_trgm_idx;
drop index if exists players_name_trgm_idx;

create index if not exists teams_search_name_trgm_idx
  on public.teams
  using gin (public.home_search_normalize(name) gin_trgm_ops);

create index if not exists players_search_name_trgm_idx
  on public.players
  using gin (public.home_search_normalize(coalesce(nullif(display_name, ''), name)) gin_trgm_ops);

create or replace function public.home_search_entities(search_text text, limit_count integer default 10)
returns table (
  id bigint,
  type text,
  name text,
  image text,
  team_name text,
  rank integer
)
language sql
stable
as $$
  with input as (
    select
      public.home_search_normalize(search_text) as normalized_query,
      greatest(1, least(coalesce(limit_count, 10), 10)) as total_limit
  ),
  teams_ranked as (
    select
      t.id::bigint as id,
      'team'::text as type,
      t.name::text as name,
      t.logo::text as image,
      null::text as team_name,
      case
        when normalized_name = input.normalized_query then 1
        when (' ' || normalized_name || ' ') like '% ' || input.normalized_query || ' %' then 2
        when normalized_name like input.normalized_query || '%' then 3
        when normalized_name like '% ' || input.normalized_query || '%' then 4
        else 5
      end as rank
    from (
      select
        id,
        name,
        logo,
        public.home_search_normalize(name) as normalized_name
      from public.teams
    ) t
    cross join input
    where input.normalized_query is not null
      and t.normalized_name is not null
      and t.normalized_name like '%' || input.normalized_query || '%'
  ),
  players_ranked as (
    select
      p.id::bigint as id,
      'player'::text as type,
      p.display_name::text as name,
      p.image_path::text as image,
      tm.name::text as team_name,
      case
        when normalized_name = input.normalized_query then 1
        when (' ' || normalized_name || ' ') like '% ' || input.normalized_query || ' %' then 2
        when normalized_name like input.normalized_query || '%' then 3
        when normalized_name like '% ' || input.normalized_query || '%' then 4
        else 5
      end as rank
    from (
      select
        id,
        display_name,
        image_path,
        team_id,
        public.home_search_normalize(coalesce(nullif(display_name, ''), name)) as normalized_name
      from public.players
    ) p
    join public.teams tm
      on tm.id = p.team_id
    cross join input
    where input.normalized_query is not null
      and p.display_name is not null
      and nullif(trim(p.display_name), '') is not null
      and nullif(trim(tm.name), '') is not null
      and p.normalized_name is not null
      and p.normalized_name like '%' || input.normalized_query || '%'
  )
  select
    combined.id,
    combined.type,
    combined.name,
    combined.image,
    combined.team_name,
    combined.rank
  from (
    select * from teams_ranked
    union all
    select * from players_ranked
  ) combined
  order by combined.rank, combined.name
  limit (select total_limit from input);
$$;

grant execute on function public.home_search_entities(text, integer) to anon;
grant execute on function public.home_search_entities(text, integer) to authenticated;
grant execute on function public.home_search_entities(text, integer) to service_role;
