create index if not exists idx_route_header_league_teams_team_lookup
  on public.league_teams (team_id, league_id, season_id);

create index if not exists idx_route_header_standings_rank_lookup
  on public.standings (league_id, season_id, points desc, goals_for desc, goals_against asc, team_id);

create index if not exists idx_route_header_events_fixture_type_lookup
  on public.events (fixture_id, type, minute, id)
  where type in (14, 15, 16, 20, 22, 23);

create or replace function public.get_team_header(
  p_team_id integer
)
returns table (
  team jsonb,
  competition_options jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_team_id is not null and p_team_id > 0 then p_team_id else null end as team_id
  ),
  team_row as (
    select
      t.id,
      t.name,
      t.logo,
      t.founded,
      t.city,
      t.venue_name,
      t.venue_capacity,
      t.league_id,
      country.name as country_name,
      country.flag_image as country_flag_image,
      colors.primary_color,
      colors.secondary_color,
      colors.text_color
    from public.teams t
    cross join normalized_args na
    left join public.countries country
      on country.id = t.country
    left join public.team_colors colors
      on colors.id = t.id
    where na.team_id is not null
      and t.id = na.team_id
  ),
  option_source as (
    select
      lt.league_id,
      lt.season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      (lt.season_id = league.current_season_id) as is_current_season
    from public.league_teams lt
    cross join normalized_args na
    join public.leagues league
      on league.id = lt.league_id
    where na.team_id is not null
      and lt.team_id = na.team_id
      and lt.league_id <> 1371
  ),
  option_ranked as (
    select
      os.*,
      row_number() over (
        partition by os.league_id
        order by os.is_current_season desc, os.season_id desc nulls last
      ) as row_rank
    from option_source os
  ),
  preferred_options as (
    select
      oranked.league_id,
      oranked.season_id,
      oranked.league_name,
      oranked.current_season_name,
      oranked.sub_type
    from option_ranked oranked
    where oranked.row_rank = 1
  ),
  fallback_option as (
    select
      league.id as league_id,
      league.current_season_id as season_id,
      league.name as league_name,
      league.current_season_name,
      league.sub_type
    from team_row tr
    join public.leagues league
      on league.id = tr.league_id
    where tr.league_id is not null
      and tr.league_id <> 1371
      and not exists (select 1 from preferred_options)
    limit 1
  ),
  options_union as (
    select * from preferred_options
    union all
    select * from fallback_option
  ),
  ranked_standings as (
    select
      ou.league_id as option_league_id,
      ou.season_id as option_season_id,
      s.team_id,
      row_number() over (
        partition by ou.league_id, coalesce(ou.season_id, -1)
        order by
          coalesce(s.points, 0) desc,
          (coalesce(s.goals_for, 0) - coalesce(s.goals_against, 0)) desc,
          coalesce(st.name, '') asc
      ) as standing_position
    from options_union ou
    join public.standings s
      on s.league_id = ou.league_id
     and (ou.season_id is null or s.season_id = ou.season_id)
    left join public.teams st
      on st.id = s.team_id
  ),
  options_with_rank as (
    select
      ou.*,
      rs.standing_position,
      case lower(coalesce(ou.sub_type, ''))
        when 'domestic' then 0
        when 'domestic_cup' then 1
        else 2
      end as type_priority
    from options_union ou
    left join ranked_standings rs
      on rs.option_league_id = ou.league_id
     and coalesce(rs.option_season_id, -1) = coalesce(ou.season_id, -1)
     and rs.team_id = (select id from team_row limit 1)
  )
  select
    jsonb_build_object(
      'id', tr.id,
      'name', tr.name,
      'logo', tr.logo,
      'founded', tr.founded,
      'city', tr.city,
      'venue_name', tr.venue_name,
      'venue_capacity', tr.venue_capacity,
      'league_id', tr.league_id,
      'leagueName', null,
      'leaguePosition', null,
      'primaryColor', tr.primary_color,
      'secondaryColor', tr.secondary_color,
      'textColor', tr.text_color,
      'country',
        case
          when tr.country_name is null and tr.country_flag_image is null then null
          else jsonb_build_object(
            'name', tr.country_name,
            'flag_image', tr.country_flag_image
          )
        end
    ) as team,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'leagueId', owr.league_id,
            'leagueName', coalesce(nullif(btrim(owr.league_name), ''), 'League ' || owr.league_id::text),
            'seasonId', owr.season_id,
            'seasonName', owr.current_season_name,
            'subType', owr.sub_type,
            'leaguePosition', owr.standing_position
          )
          order by owr.type_priority asc, owr.league_name asc
        )
        from options_with_rank owr
      ),
      '[]'::jsonb
    ) as competition_options
  from team_row tr;
$$;

comment on function public.get_team_header(integer) is
  'Read model for team route header. Returns team identity, colors, country, visible competition options, and standings rank facts; labels and header rendering remain in TypeScript.';

grant execute on function public.get_team_header(integer) to anon;
grant execute on function public.get_team_header(integer) to authenticated;
grant execute on function public.get_team_header(integer) to service_role;

create or replace function public.get_player_header(
  p_player_id integer
)
returns table (
  player jsonb,
  competition_options jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_player_id is not null and p_player_id > 0 then p_player_id else null end as player_id
  ),
  player_row as (
    select
      p.id,
      coalesce(nullif(p.display_name, ''), p.name) as display_name,
      p.image_path,
      p.captain,
      p.jersey,
      p.date_of_birth,
      p.start,
      p.end,
      p.height,
      p.weight,
      country.name as country_name,
      country.flag_image as country_flag_image,
      position_type.id as position_id,
      position_type.name as position_name,
      detailed_position_type.id as detailed_position_id,
      detailed_position_type.name as detailed_position_name,
      team.id as team_id,
      team.name as team_name,
      team.logo as team_logo,
      team.short_code as team_short_code,
      team.league_id as team_league_id,
      colors.primary_color as team_primary_color,
      colors.text_color as team_text_color
    from public.players p
    cross join normalized_args na
    left join public.countries country
      on country.id = p.country_id
    left join public.type position_type
      on position_type.id = p.position_id
    left join public.type detailed_position_type
      on detailed_position_type.id = p.detailed_position_id
    left join public.teams team
      on team.id = p.team_id
    left join public.team_colors colors
      on colors.id = team.id
    where na.player_id is not null
      and p.id = na.player_id
  ),
  option_source as (
    select
      lt.league_id,
      lt.season_id,
      league.name as league_name,
      league.current_season_id,
      league.current_season_name,
      league.sub_type,
      (lt.season_id = league.current_season_id) as is_current_season
    from public.league_teams lt
    join player_row pr
      on pr.team_id = lt.team_id
    join public.leagues league
      on league.id = lt.league_id
    where lt.league_id <> 1371
  ),
  option_ranked as (
    select
      os.*,
      row_number() over (
        partition by os.league_id
        order by os.is_current_season desc, os.season_id desc nulls last
      ) as row_rank
    from option_source os
  ),
  preferred_options as (
    select
      oranked.league_id,
      oranked.season_id,
      oranked.league_name,
      oranked.current_season_name,
      oranked.sub_type
    from option_ranked oranked
    where oranked.row_rank = 1
  ),
  fallback_option as (
    select
      league.id as league_id,
      league.current_season_id as season_id,
      league.name as league_name,
      league.current_season_name,
      league.sub_type
    from player_row pr
    join public.leagues league
      on league.id = pr.team_league_id
    where pr.team_league_id is not null
      and pr.team_league_id <> 1371
      and not exists (select 1 from preferred_options)
    limit 1
  ),
  options_union as (
    select * from preferred_options
    union all
    select * from fallback_option
  ),
  options_ordered as (
    select
      ou.*,
      case lower(coalesce(ou.sub_type, ''))
        when 'domestic' then 0
        when 'domestic_cup' then 1
        else 2
      end as type_priority
    from options_union ou
  )
  select
    jsonb_build_object(
      'id', pr.id,
      'display_name', pr.display_name,
      'image_path', pr.image_path,
      'captain', pr.captain,
      'jersey', pr.jersey,
      'date_of_birth', pr.date_of_birth,
      'start', pr.start,
      'end', pr.end,
      'height', pr.height,
      'weight', pr.weight,
      'country',
        case
          when pr.country_name is null and pr.country_flag_image is null then null
          else jsonb_build_object(
            'name', pr.country_name,
            'flag_image', pr.country_flag_image
          )
        end,
      'position',
        case
          when pr.position_id is null then null
          else jsonb_build_object(
            'id', pr.position_id,
            'name', pr.position_name
          )
        end,
      'detailed_position',
        case
          when pr.detailed_position_id is null then null
          else jsonb_build_object(
            'id', pr.detailed_position_id,
            'name', pr.detailed_position_name
          )
        end,
      'team',
        case
          when pr.team_id is null then null
          else jsonb_build_object(
            'id', pr.team_id,
            'name', pr.team_name,
            'logo', pr.team_logo,
            'shortCode', pr.team_short_code,
            'primaryColor', pr.team_primary_color,
            'textColor', pr.team_text_color
          )
        end
    ) as player,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'leagueId', oo.league_id,
            'leagueName', coalesce(nullif(btrim(oo.league_name), ''), 'League ' || oo.league_id::text),
            'seasonId', oo.season_id,
            'seasonName', oo.current_season_name,
            'subType', oo.sub_type
          )
          order by oo.type_priority asc, oo.league_name asc
        )
        from options_ordered oo
      ),
      '[]'::jsonb
    ) as competition_options
  from player_row pr;
$$;

comment on function public.get_player_header(integer) is
  'Read model for player route header. Returns player identity, position, country, team color facts, and visible competition options; labels and header rendering remain in TypeScript.';

grant execute on function public.get_player_header(integer) to anon;
grant execute on function public.get_player_header(integer) to authenticated;
grant execute on function public.get_player_header(integer) to service_role;

create or replace function public.get_league_header(
  p_league_id integer
)
returns table (
  league jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_league_id is not null and p_league_id > 0 then p_league_id else null end as league_id
  )
  select
    jsonb_build_object(
      'id', league.id::text,
      'name', league.name,
      'country', coalesce(country.name, 'N/A'),
      'logo', league.logo,
      'countryFlag', country.flag_image,
      'subType', league.sub_type,
      'currentSeasonName', league.current_season_name,
      'season', league.season,
      'startingAt', league.starting_at,
      'endingAt', league.ending_at,
      'lastUpdated', league.last_updated,
      'backgroundColor', colors.background_color,
      'textColor', colors.text_color
    ) as league
  from public.leagues league
  cross join normalized_args na
  left join public.countries country
    on country.id = league.country
  left join public.league_colors colors
    on colors.id = league.id
  where na.league_id is not null
    and league.id = na.league_id;
$$;

comment on function public.get_league_header(integer) is
  'Read model for league route header. Returns league identity, country, season dates, and color facts; localized labels and rendering remain in TypeScript.';

grant execute on function public.get_league_header(integer) to anon;
grant execute on function public.get_league_header(integer) to authenticated;
grant execute on function public.get_league_header(integer) to service_role;

create or replace function public.get_match_header(
  p_match_id integer
)
returns table (
  match jsonb,
  events jsonb,
  penalty_shootout jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case when p_match_id is not null and p_match_id > 0 then p_match_id else null end as match_id
  ),
  match_row as (
    select
      fixture.id,
      fixture.status,
      fixture.date,
      fixture.league_id,
      fixture.home_team_id,
      fixture.away_team_id,
      fixture.referee_id,
      fixture.round,
      fixture.name_round,
      fixture.score_home,
      fixture.score_away,
      home_team.name as home_team_name,
      home_team.logo as home_team_logo,
      home_team.venue_name as home_team_venue_name,
      away_team.name as away_team_name,
      away_team.logo as away_team_logo,
      referee.common_name as referee_common_name,
      league.name as league_name,
      league.season as league_season,
      league.current_season_name as league_current_season_name,
      league.sub_type as league_sub_type
    from public.fixtures fixture
    cross join normalized_args na
    left join public.teams home_team
      on home_team.id = fixture.home_team_id
    left join public.teams away_team
      on away_team.id = fixture.away_team_id
    left join public.referees referee
      on referee.id = fixture.referee_id
    left join public.leagues league
      on league.id = fixture.league_id
    where na.match_id is not null
      and fixture.id = na.match_id
  ),
  event_rows as (
    select
      e.id,
      e.type as type_id,
      coalesce(e.minute, 0) as minute_sort,
      e.player_id,
      e.participant_id,
      coalesce(nullif(player.display_name, ''), player.name) as player_display_name,
      player.name as player_name,
      player.team_id as player_team_id,
      case
        when e.type = 15 then
          case when player.team_id = mr.home_team_id then 'away' else 'home' end
        else
          case when player.team_id = mr.home_team_id then 'home' else 'away' end
      end as event_side,
      case
        when e.participant_id = mr.home_team_id then 'home'
        when e.participant_id = mr.away_team_id then 'away'
        when e.participant_id is null and player.team_id = mr.home_team_id then 'home'
        when e.participant_id is null and player.team_id = mr.away_team_id then 'away'
        else null
      end as shootout_side
    from public.events e
    join match_row mr
      on mr.id = e.fixture_id
    left join public.players player
      on player.id = e.player_id
    where e.type in (14, 15, 16, 20, 22, 23)
      and e.player_id is not null
  ),
  grouped_goal_events as (
    select
      er.event_side as side,
      min(er.minute_sort) as sort_value,
      min(er.id) as item_id,
      jsonb_build_object(
        'id', (array_agg(er.id order by er.minute_sort asc, er.id asc))[1],
        'type', (array_agg(er.type_id order by er.minute_sort asc, er.id asc))[1],
        'name', (array_agg(er.player_name order by er.minute_sort asc, er.id asc))[1],
        'display_name', (array_agg(er.player_display_name order by er.minute_sort asc, er.id asc))[1],
        'minute', string_agg(er.minute_sort::text, ', ' order by er.minute_sort asc, er.id asc),
        'player_id', er.player_id
      ) as item
    from event_rows er
    where er.type_id in (14, 15, 16)
      and er.event_side is not null
    group by er.event_side, er.player_id
  ),
  single_events as (
    select
      er.event_side as side,
      er.minute_sort as sort_value,
      er.id as item_id,
      jsonb_build_object(
        'id', er.id,
        'type', er.type_id,
        'name', er.player_name,
        'display_name', er.player_display_name,
        'minute', er.minute_sort,
        'player_id', er.player_id
      ) as item
    from event_rows er
    where er.type_id not in (14, 15, 16, 22, 23)
      and er.event_side is not null
  ),
  event_items as (
    select * from grouped_goal_events
    union all
    select * from single_events
  ),
  shootout_ranked as (
    select
      er.shootout_side as side,
      er.id,
      er.player_id,
      er.player_display_name,
      coalesce(er.participant_id, er.player_team_id) as team_id,
      er.minute_sort as order_value,
      (er.type_id = 23) as scored,
      row_number() over (
        partition by er.shootout_side
        order by er.minute_sort asc, er.id asc
      ) as team_attempt_number
    from event_rows er
    where er.type_id in (22, 23)
      and er.shootout_side is not null
  ),
  events_json as (
    select jsonb_build_object(
      'home',
        coalesce(
          (
            select jsonb_agg(ei.item order by ei.sort_value asc, ei.item_id asc)
            from event_items ei
            where ei.side = 'home'
          ),
          '[]'::jsonb
        ),
      'away',
        coalesce(
          (
            select jsonb_agg(ei.item order by ei.sort_value asc, ei.item_id asc)
            from event_items ei
            where ei.side = 'away'
          ),
          '[]'::jsonb
        )
    ) as payload
  ),
  shootout_json as (
    select jsonb_build_object(
      'home',
        coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', sr.id,
                'player_id', sr.player_id,
                'playerName', sr.player_display_name,
                'team_id', sr.team_id,
                'order', sr.order_value,
                'teamAttemptNumber', sr.team_attempt_number,
                'scored', sr.scored
              )
              order by sr.team_attempt_number asc
            )
            from shootout_ranked sr
            where sr.side = 'home'
          ),
          '[]'::jsonb
        ),
      'away',
        coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', sr.id,
                'player_id', sr.player_id,
                'playerName', sr.player_display_name,
                'team_id', sr.team_id,
                'order', sr.order_value,
                'teamAttemptNumber', sr.team_attempt_number,
                'scored', sr.scored
              )
              order by sr.team_attempt_number asc
            )
            from shootout_ranked sr
            where sr.side = 'away'
          ),
          '[]'::jsonb
        )
    ) as payload
  )
  select
    jsonb_build_object(
      'id', mr.id,
      'status', coalesce(mr.status, ''),
      'date', mr.date,
      'league_id', mr.league_id,
      'home_team_id', mr.home_team_id,
      'away_team_id', mr.away_team_id,
      'referee_id', mr.referee_id,
      'round', mr.round,
      'name_round', mr.name_round,
      'score_home', mr.score_home,
      'score_away', mr.score_away,
      'home_team',
        case
          when mr.home_team_id is null then null
          else jsonb_build_object(
            'id', mr.home_team_id,
            'name', mr.home_team_name,
            'logo', mr.home_team_logo,
            'venue_name', mr.home_team_venue_name
          )
        end,
      'away_team',
        case
          when mr.away_team_id is null then null
          else jsonb_build_object(
            'id', mr.away_team_id,
            'name', mr.away_team_name,
            'logo', mr.away_team_logo
          )
        end,
      'referee',
        case
          when mr.referee_id is null then null
          else jsonb_build_object(
            'common_name', mr.referee_common_name
          )
        end,
      'league',
        case
          when mr.league_id is null then null
          else jsonb_build_object(
            'id', mr.league_id,
            'name', mr.league_name,
            'season', mr.league_season,
            'current_season_name', mr.league_current_season_name,
            'sub_type', mr.league_sub_type
          )
        end
    ) as match,
    ej.payload as events,
    sj.payload as penalty_shootout
  from match_row mr
  cross join events_json ej
  cross join shootout_json sj;
$$;

comment on function public.get_match_header(integer) is
  'Read model for match route header. Returns fixture identity, teams, league/referee facts, scorer events, and penalty shootout attempts; formatting, navigation, and market picker state remain in TypeScript.';

grant execute on function public.get_match_header(integer) to anon;
grant execute on function public.get_match_header(integer) to authenticated;
grant execute on function public.get_match_header(integer) to service_role;
