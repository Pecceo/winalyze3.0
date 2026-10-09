create or replace function public.referees_by_league(league_id integer)
returns table (
  id bigint,
  common_name text,
  country_id bigint,
  referee_statistics jsonb
)
language sql
stable
as $$
  with league_referees as (
    select distinct f.referee_id
    from public.fixtures f
    where f.league_id = referees_by_league.league_id
      and f.referee_id is not null
      and f.status in ('FT', 'AET', 'PEN')
  )
  select
    r.id,
    r.common_name,
    r.country_id,
    case
      when rs.referee_id is null then null
      else jsonb_build_object(
        'league_id', rs.league_id,
        'matches_count', rs.matches_count,
        'avg_fouls_per_match', rs.avg_fouls_per_match,
        'avg_yellow_cards_per_match', rs.avg_yellow_cards_per_match,
        'avg_red_cards_per_match', rs.avg_red_cards_per_match
      )
    end as referee_statistics
  from league_referees lr
  join public.referees r on r.id = lr.referee_id
  left join public.referee_statistics rs
    on rs.referee_id = r.id
   and rs.league_id = referees_by_league.league_id
  order by r.common_name nulls last, r.id;
$$;

grant execute on function public.referees_by_league(integer) to anon;
grant execute on function public.referees_by_league(integer) to authenticated;
grant execute on function public.referees_by_league(integer) to service_role;
