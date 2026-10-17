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
      fixture.season_id,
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
          case
            when player.team_id = mr.home_team_id then 'away'
            when player.team_id = mr.away_team_id then 'home'
            when e.participant_id = mr.home_team_id then 'home'
            when e.participant_id = mr.away_team_id then 'away'
            else null
          end
        else
          case
            when e.participant_id = mr.home_team_id then 'home'
            when e.participant_id = mr.away_team_id then 'away'
            when e.participant_id is null and player.team_id = mr.home_team_id then 'home'
            when e.participant_id is null and player.team_id = mr.away_team_id then 'away'
            else null
          end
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
      'season_id', mr.season_id,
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
            'season', coalesce(mr.season_id, mr.league_season),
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
  'Read model for match route header. Uses event participant_id before the player current team to keep scorer sides stable after transfers.';

grant execute on function public.get_match_header(integer) to anon;
grant execute on function public.get_match_header(integer) to authenticated;
grant execute on function public.get_match_header(integer) to service_role;
