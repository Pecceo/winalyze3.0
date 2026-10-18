create index if not exists referees_search_name_trgm_idx
  on public.referees
  using gin (
    public.home_search_normalize(
      coalesce(nullif(trim(display_name), ''), nullif(trim(common_name), ''), nullif(trim(name), ''))
    ) gin_trgm_ops
  );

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
        when t.normalized_name = input.normalized_query then 1
        when (' ' || t.normalized_name || ' ') like '% ' || input.normalized_query || ' %' then 2
        when t.normalized_name like input.normalized_query || '%' then 3
        when t.normalized_name like '% ' || input.normalized_query || '%' then 4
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
        when p.normalized_name = input.normalized_query then 1
        when (' ' || p.normalized_name || ' ') like '% ' || input.normalized_query || ' %' then 2
        when p.normalized_name like input.normalized_query || '%' then 3
        when p.normalized_name like '% ' || input.normalized_query || '%' then 4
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
  ),
  referees_ranked as (
    select
      r.id::bigint as id,
      'referee'::text as type,
      r.resolved_name::text as name,
      r.image_path::text as image,
      null::text as team_name,
      case
        when r.normalized_name = input.normalized_query then 1
        when (' ' || r.normalized_name || ' ') like '% ' || input.normalized_query || ' %' then 2
        when r.normalized_name like input.normalized_query || '%' then 3
        when r.normalized_name like '% ' || input.normalized_query || '%' then 4
        else 5
      end as rank
    from (
      select
        id,
        image_path,
        coalesce(
          nullif(trim(display_name), ''),
          nullif(trim(common_name), ''),
          nullif(trim(name), '')
        ) as resolved_name,
        public.home_search_normalize(
          coalesce(
            nullif(trim(display_name), ''),
            nullif(trim(common_name), ''),
            nullif(trim(name), '')
          )
        ) as normalized_name
      from public.referees
    ) r
    cross join input
    where input.normalized_query is not null
      and r.resolved_name is not null
      and r.normalized_name is not null
      and r.normalized_name like '%' || input.normalized_query || '%'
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
    union all
    select * from referees_ranked
  ) combined
  order by combined.rank, combined.name
  limit (select total_limit from input);
$$;

grant execute on function public.home_search_entities(text, integer) to anon;
grant execute on function public.home_search_entities(text, integer) to authenticated;
grant execute on function public.home_search_entities(text, integer) to service_role;
