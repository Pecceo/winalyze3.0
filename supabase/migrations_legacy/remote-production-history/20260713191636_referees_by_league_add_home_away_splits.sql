CREATE OR REPLACE FUNCTION public.referees_by_league(league_id integer, season_id integer DEFAULT NULL::integer)
 RETURNS TABLE(id bigint, common_name text, country_id bigint, referee_statistics jsonb)
 LANGUAGE sql
 STABLE
AS $function$
  with league_referees as (
    select distinct f.referee_id
    from public.fixtures f
    where f.league_id = referees_by_league.league_id
      and (referees_by_league.season_id is null or f.season_id = referees_by_league.season_id)
      and f.referee_id is not null
      and f.status in ('FT', 'AET', 'PEN')
  ),
  stats_scope as (
    select
      rs.referee_id,
      rs.league_id,
      case
        when referees_by_league.season_id is null then null::integer
        else max(rs.season_id)
      end as season_id,
      coalesce(sum(rs.matches_count), 0)::integer as matches_count,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_fouls_per_match, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_fouls_per_match,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_fouls_home, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_fouls_home,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_fouls_away, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_fouls_away,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_yellow_cards_per_match, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_yellow_cards_per_match,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_yellow_cards_home, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_yellow_cards_home,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_yellow_cards_away, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_yellow_cards_away,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_red_cards_per_match, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_red_cards_per_match,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_red_cards_home, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_red_cards_home,
      case
        when coalesce(sum(rs.matches_count), 0) > 0 then
          sum(coalesce(rs.avg_red_cards_away, 0) * rs.matches_count)::double precision /
          sum(rs.matches_count)::double precision
        else null
      end as avg_red_cards_away
    from public.referee_statistics rs
    where rs.league_id = referees_by_league.league_id
      and (referees_by_league.season_id is null or rs.season_id = referees_by_league.season_id)
    group by rs.referee_id, rs.league_id
  )
  select
    r.id,
    r.common_name,
    r.country_id,
    case
      when ss.referee_id is null then null
      else jsonb_build_object(
        'league_id', ss.league_id,
        'season_id', ss.season_id,
        'matches_count', ss.matches_count,
        'avg_fouls_per_match', ss.avg_fouls_per_match,
        'avg_fouls_home', ss.avg_fouls_home,
        'avg_fouls_away', ss.avg_fouls_away,
        'avg_yellow_cards_per_match', ss.avg_yellow_cards_per_match,
        'avg_yellow_cards_home', ss.avg_yellow_cards_home,
        'avg_yellow_cards_away', ss.avg_yellow_cards_away,
        'avg_red_cards_per_match', ss.avg_red_cards_per_match,
        'avg_red_cards_home', ss.avg_red_cards_home,
        'avg_red_cards_away', ss.avg_red_cards_away
      )
    end as referee_statistics
  from league_referees lr
  join public.referees r on r.id = lr.referee_id
  left join stats_scope ss on ss.referee_id = r.id
  order by r.common_name nulls last, r.id;
$function$;;
