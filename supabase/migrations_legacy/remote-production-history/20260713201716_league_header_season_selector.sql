create or replace function public.get_league_header_for_season(
  p_league_id integer,
  p_season_id integer default null
)
returns table(league jsonb, season_options jsonb)
language sql
stable
set search_path to 'public'
as $function$
  with normalized_args as (
    select
      case when p_league_id is not null and p_league_id > 0 then p_league_id else null end as league_id,
      case when p_season_id is not null and p_season_id > 0 then p_season_id else null end as season_id
  ),
  identity as (
    select
      l.*,
      c.name as country_name,
      c.flag_image as country_flag,
      lc.background_color,
      lc.text_color
    from public.leagues l
    cross join normalized_args na
    left join public.countries c on c.id = l.country
    left join public.league_colors lc on lc.id = l.id
    where na.league_id is not null and l.id = na.league_id
  ),
  available_seasons as (
    select s.*
    from public.seasons s
    cross join normalized_args na
    where s.league_id = na.league_id
  ),
  selected_season as (
    select s.*
    from available_seasons s
    cross join identity i
    cross join normalized_args na
    order by
      case
        when na.season_id is not null and s.id = na.season_id then 0
        when s.id = coalesce(i.current_season_id, i.season) then 1
        when s.current is true then 2
        else 3
      end,
      s.starting_at desc nulls last,
      s.id desc
    limit 1
  ),
  base as (
    select
      i.id,
      i.name,
      i.logo,
      i.country_name,
      i.country_flag,
      i.sub_type,
      coalesce(ss.id, i.current_season_id, i.season) as season,
      coalesce(ss.name, i.current_season_name) as current_season_name,
      coalesce(ss.starting_at::text, i.starting_at) as starting_at,
      coalesce(ss.ending_at::text, i.ending_at) as ending_at,
      coalesce(ss.last_updated, i.last_updated) as last_updated,
      i.background_color,
      i.text_color
    from identity i
    left join selected_season ss on true
  ),
  leader as (
    select s.team_id, t.name, t.logo, s.points, s.played
    from base b
    join public.standings s on s.league_id = b.id and s.season_id = b.season
    join public.teams t on t.id = s.team_id
    order by
      s.points desc nulls last,
      (coalesce(s.goals_for, 0) - coalesce(s.goals_against, 0)) desc,
      coalesce(s.goals_for, 0) desc
    limit 1
  ),
  scorer as (
    select p.id as player_id, p.display_name, p.image_path, pgs.total_goals
    from base b
    join public.player_general_stats pgs
      on pgs.league_id = b.id and pgs.season_id = b.season
    join public.players p on p.id = pgs.player_id
    where pgs.total_goals is not null and pgs.total_goals > 0
    order by pgs.total_goals desc
    limit 1
  ),
  next_fixture as (
    select nullif(regexp_replace(coalesce(f.round, ''), '\D', '', 'g'), '')::int as round
    from base b
    join public.fixtures f on f.league_id = b.id and f.season_id = b.season
    where f.status not in ('FT', 'FT_PEN', 'AET', 'AWARDED', 'CANCL', 'POSTP')
      and f.date >= now()
    order by f.date asc
    limit 1
  ),
  fixture_stats as (
    select
      count(*) filter (where f.status in ('FT', 'FT_PEN', 'AET', 'AWARDED')) as played_matches,
      count(*) as total_matches,
      max(nullif(regexp_replace(coalesce(f.round, ''), '\D', '', 'g'), '')::int)
        filter (where f.status in ('FT', 'FT_PEN', 'AET', 'AWARDED')) as last_played_round,
      max(nullif(regexp_replace(coalesce(f.round, ''), '\D', '', 'g'), '')::int) as total_rounds,
      round(
        avg(f.score_home + f.score_away)
          filter (where f.status in ('FT', 'FT_PEN', 'AET', 'AWARDED'))::numeric,
        2
      ) as avg_goals
    from base b
    join public.fixtures f on f.league_id = b.id and f.season_id = b.season
  ),
  teams_count as (
    select count(*) as n
    from base b
    join public.standings s on s.league_id = b.id and s.season_id = b.season
  ),
  season_list as (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'name', s.name,
          'current', coalesce(s.current, false),
          'startingAt', s.starting_at,
          'endingAt', s.ending_at
        )
        order by s.starting_at desc nulls last, s.id desc
      ),
      '[]'::jsonb
    ) as options
    from available_seasons s
  )
  select
    jsonb_build_object(
      'id', b.id::text,
      'name', b.name,
      'country', coalesce(b.country_name, 'N/A'),
      'logo', b.logo,
      'countryFlag', b.country_flag,
      'subType', b.sub_type,
      'currentSeasonName', b.current_season_name,
      'season', b.season,
      'startingAt', b.starting_at,
      'endingAt', b.ending_at,
      'lastUpdated', b.last_updated,
      'backgroundColor', b.background_color,
      'textColor', b.text_color,
      'teamsCount', coalesce((select n from teams_count), 0),
      'leader', (
        select jsonb_build_object(
          'teamId', ld.team_id::text,
          'name', ld.name,
          'logo', ld.logo,
          'points', ld.points,
          'played', ld.played
        )
        from leader ld
      ),
      'topScorer', (
        select jsonb_build_object(
          'playerId', sc.player_id::text,
          'name', sc.display_name,
          'image', sc.image_path,
          'goals', sc.total_goals
        )
        from scorer sc
      ),
      'progress', (
        select jsonb_build_object(
          'playedMatches', fs.played_matches,
          'totalMatches', fs.total_matches,
          'currentRound', coalesce((select round from next_fixture), fs.last_played_round),
          'totalRounds', fs.total_rounds,
          'avgGoals', fs.avg_goals
        )
        from fixture_stats fs
        where fs.total_matches > 0
      )
    ) as league,
    (select options from season_list) as season_options
  from base b;
$function$;

comment on function public.get_league_header_for_season(integer, integer) is
  'Returns the league header read model and season selector options for one selected season.';

grant execute on function public.get_league_header_for_season(integer, integer)
  to anon, authenticated, service_role;;
