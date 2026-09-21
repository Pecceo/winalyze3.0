create or replace function public.get_league_header_season_read_model(
  p_league_id integer,
  p_season_id integer default null
)
returns table(league jsonb, season_options jsonb)
language sql
stable
set search_path to 'public'
as $function$
  with identity as (
    select
      l.id,
      coalesce(l.current_season_id, l.season) as current_season_id
    from public.leagues l
    where p_league_id is not null
      and p_league_id > 0
      and l.id = p_league_id
  ),
  eligible_seasons as (
    select s.*
    from public.seasons s
    join identity i on i.id = s.league_id
    where s.id = i.current_season_id
       or exists (
         select 1
         from public.fixtures f
         where f.league_id = s.league_id
           and f.season_id = s.id
       )
  ),
  selected_season as (
    select s.id
    from eligible_seasons s
    cross join identity i
    order by
      case
        when p_season_id is not null and p_season_id > 0 and s.id = p_season_id then 0
        when s.id = i.current_season_id then 1
        when s.current is true then 2
        else 3
      end,
      s.starting_at desc nulls last,
      s.id desc
    limit 1
  ),
  raw as (
    select r.*
    from identity i
    cross join lateral public.get_league_header_for_season(
      i.id,
      (select ss.id from selected_season ss)
    ) r
  )
  select
    r.league,
    coalesce(
      (
        select jsonb_agg(option_row.value order by option_row.ordinality)
        from jsonb_array_elements(r.season_options) with ordinality as option_row(value, ordinality)
        join eligible_seasons es on es.id = (option_row.value->>'id')::integer
      ),
      '[]'::jsonb
    ) as season_options
  from raw r;
$function$;

comment on function public.get_league_header_season_read_model(integer, integer) is
  'Returns one season-scoped league header and only season options backed by fixtures, while preserving the current season.';

grant execute on function public.get_league_header_season_read_model(integer, integer)
  to anon, authenticated, service_role;;
