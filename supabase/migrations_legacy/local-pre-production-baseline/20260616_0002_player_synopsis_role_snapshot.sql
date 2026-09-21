create index if not exists idx_player_synopsis_starts_lineups_lookup
  on public.lineups (player_id, type_id, fixture_id);

create or replace function public.get_player_synopsis_summary(
  p_player_id integer,
  p_scope_mode text default 'all',
  p_league_ids integer[] default null,
  p_single_league_id integer default null,
  p_single_season_id integer default null
)
returns table (
  overview jsonb,
  general_stats jsonb,
  season_stats jsonb,
  sidelined_count integer,
  used_season_fallback boolean,
  missing_flags jsonb
)
language sql
stable
set search_path = public
as $$
  with normalized_args as (
    select
      case
        when lower(coalesce(p_scope_mode, 'all')) = 'single' then 'single'
        else 'all'
      end as scope_mode,
      case
        when p_player_id is not null and p_player_id > 0 then p_player_id
        else null
      end as player_id,
      case
        when p_single_league_id is not null and p_single_league_id > 0 then p_single_league_id
        else null
      end as single_league_id,
      case
        when p_single_season_id is not null and p_single_season_id > 0 then p_single_season_id
        else null
      end as single_season_id,
      array(
        select distinct requested.league_id
        from unnest(coalesce(p_league_ids, array[]::integer[])) as requested(league_id)
        where requested.league_id is not null
          and requested.league_id > 0
      ) as league_ids
  ),
  general_source_rows as (
    select
      pgs.player_id::integer as player_id,
      pgs.league_id::integer as league_id,
      pgs.season_id::integer as season_id,
      pgs.matches_played::integer as matches_played,
      pgs.minutes_played_avg::numeric as minutes_played_avg,
      pgs.rating_avg::numeric as rating_avg,
      pgs.goals_avg::numeric as goals_avg,
      pgs.expected_goals_avg::numeric as expected_goals_avg,
      pgs.assists_avg::numeric as assists_avg,
      pgs.expected_assists_avg::numeric as expected_assists_avg,
      pgs.shots_total_avg::numeric as shots_total_avg,
      pgs.shots_on_target_avg::numeric as shots_on_target_avg,
      pgs.shots_off_target_avg::numeric as shots_off_target_avg,
      pgs.key_passes_avg::numeric as key_passes_avg,
      pgs.big_chances_created_avg::numeric as big_chances_created_avg,
      pgs.big_chances_missed_avg::numeric as big_chances_missed_avg,
      pgs.accurate_passes_percentage_avg::numeric as accurate_passes_percentage_avg,
      pgs.passes_avg::numeric as passes_avg,
      pgs.passes_in_final_third_avg::numeric as passes_in_final_third_avg,
      pgs.dribble_attempts_avg::numeric as dribble_attempts_avg,
      pgs.successful_dribbles_avg::numeric as successful_dribbles_avg,
      pgs.interceptions_avg::numeric as interceptions_avg,
      pgs.tackles_avg::numeric as tackles_avg,
      pgs.tackles_won_avg::numeric as tackles_won_avg,
      pgs.duels_won_avg::numeric as duels_won_avg,
      pgs.duels_lost_avg::numeric as duels_lost_avg,
      pgs.total_duels_avg::numeric as total_duels_avg,
      pgs.aerials_won_avg::numeric as aerials_won_avg,
      pgs.aerials_lost_avg::numeric as aerials_lost_avg,
      pgs.fouls_avg::numeric as fouls_avg,
      pgs.fouls_drawn_avg::numeric as fouls_drawn_avg,
      pgs.dribbled_past_avg::numeric as dribbled_past_avg,
      pgs.clearances_avg::numeric as clearances_avg,
      pgs.long_balls_avg::numeric as long_balls_avg,
      pgs.long_balls_won_avg::numeric as long_balls_won_avg,
      pgs.backward_passes_avg::numeric as backward_passes_avg,
      pgs.dispossessed_avg::numeric as dispossessed_avg,
      pgs.possession_lost_avg::numeric as possession_lost_avg,
      pgs.ball_recovery_avg::numeric as ball_recovery_avg,
      pgs.saves_avg::numeric as saves_avg,
      pgs.cleansheets_avg::numeric as cleansheets_avg,
      pgs.goals_conceded_avg::numeric as goals_conceded_avg,
      pgs.expected_goals_prevented_avg::numeric as expected_goals_prevented_avg,
      pgs.total_goals::numeric as total_goals,
      pgs.total_assists::numeric as total_assists,
      pgs.total_saves::numeric as total_saves,
      pgs.total_cleansheets::numeric as total_cleansheets,
      pgs.total_yellow_cards::numeric as total_yellow_cards,
      pgs.total_red_cards::numeric as total_red_cards
    from public.player_general_stats pgs
    cross join normalized_args na
    where na.player_id is not null
      and pgs.player_id = na.player_id
      and (
        (
          na.scope_mode = 'single'
          and (
            na.single_league_id is null
            or pgs.league_id = na.single_league_id
          )
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or pgs.league_id = any(na.league_ids)
          )
        )
      )
  ),
  general_season_state as (
    select
      case
        when na.scope_mode <> 'single' or na.single_season_id is null then true
        when exists (
          select 1
          from general_source_rows gsr
          where gsr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
  ),
  selected_general_rows as (
    select gsr.*
    from general_source_rows gsr
    cross join normalized_args na
    cross join general_season_state gss
    where na.scope_mode <> 'single'
      or na.single_season_id is null
      or not gss.use_requested_season
      or gsr.season_id = na.single_season_id
  ),
  selected_general_scopes as (
    select distinct
      league_id,
      season_id
    from selected_general_rows
    where league_id is not null
      and season_id is not null
  ),
  general_aggregate as (
    select
      count(sgr.player_id)::integer as row_count,
      case
        when na.scope_mode = 'single' then na.single_league_id
        else min(sgr.league_id)
      end::integer as league_id,
      case
        when na.scope_mode = 'single' and na.single_season_id is not null then na.single_season_id
        else max(sgr.season_id)
      end::integer as season_id,
      coalesce(sum(coalesce(sgr.matches_played, 0)), 0)::integer as matches_played,
      coalesce(sum(coalesce(sgr.total_goals, 0)), 0)::integer as total_goals,
      coalesce(sum(coalesce(sgr.total_assists, 0)), 0)::integer as total_assists,
      coalesce(sum(coalesce(sgr.total_saves, 0)), 0)::integer as total_saves,
      coalesce(sum(coalesce(sgr.total_cleansheets, 0)), 0)::integer as total_cleansheets,
      coalesce(sum(coalesce(sgr.total_yellow_cards, 0)), 0)::integer as total_yellow_cards,
      coalesce(sum(coalesce(sgr.total_red_cards, 0)), 0)::integer as total_red_cards
    from normalized_args na
    left join selected_general_rows sgr
      on true
    group by na.scope_mode, na.single_league_id, na.single_season_id
  ),
  starts_aggregate as (
    select count(distinct l.fixture_id)::integer as total_starts
    from normalized_args na
    join public.lineups l
      on na.player_id is not null
      and l.player_id = na.player_id
      and l.type_id = 11
    join public.fixtures f
      on f.id = l.fixture_id
    join selected_general_scopes sgs
      on sgs.league_id = f.league_id
      and sgs.season_id = f.season_id
  ),
  general_metric_rows as (
    select
      metric.metric_key,
      metric.metric_value,
      greatest(coalesce(sgr.matches_played, 0), 1)::numeric as metric_weight
    from selected_general_rows sgr
    cross join lateral (
      values
        ('minutes_played_avg', sgr.minutes_played_avg),
        ('rating_avg', sgr.rating_avg),
        ('goals_avg', sgr.goals_avg),
        ('expected_goals_avg', sgr.expected_goals_avg),
        ('assists_avg', sgr.assists_avg),
        ('expected_assists_avg', sgr.expected_assists_avg),
        ('shots_total_avg', sgr.shots_total_avg),
        ('shots_on_target_avg', sgr.shots_on_target_avg),
        ('shots_off_target_avg', sgr.shots_off_target_avg),
        ('key_passes_avg', sgr.key_passes_avg),
        ('big_chances_created_avg', sgr.big_chances_created_avg),
        ('big_chances_missed_avg', sgr.big_chances_missed_avg),
        ('accurate_passes_percentage_avg', sgr.accurate_passes_percentage_avg),
        ('passes_avg', sgr.passes_avg),
        ('passes_in_final_third_avg', sgr.passes_in_final_third_avg),
        ('dribble_attempts_avg', sgr.dribble_attempts_avg),
        ('successful_dribbles_avg', sgr.successful_dribbles_avg),
        ('interceptions_avg', sgr.interceptions_avg),
        ('tackles_avg', sgr.tackles_avg),
        ('tackles_won_avg', sgr.tackles_won_avg),
        ('duels_won_avg', sgr.duels_won_avg),
        ('duels_lost_avg', sgr.duels_lost_avg),
        ('total_duels_avg', sgr.total_duels_avg),
        ('aerials_won_avg', sgr.aerials_won_avg),
        ('aerials_lost_avg', sgr.aerials_lost_avg),
        ('fouls_avg', sgr.fouls_avg),
        ('fouls_drawn_avg', sgr.fouls_drawn_avg),
        ('dribbled_past_avg', sgr.dribbled_past_avg),
        ('clearances_avg', sgr.clearances_avg),
        ('long_balls_avg', sgr.long_balls_avg),
        ('long_balls_won_avg', sgr.long_balls_won_avg),
        ('backward_passes_avg', sgr.backward_passes_avg),
        ('dispossessed_avg', sgr.dispossessed_avg),
        ('possession_lost_avg', sgr.possession_lost_avg),
        ('ball_recovery_avg', sgr.ball_recovery_avg),
        ('saves_avg', sgr.saves_avg),
        ('cleansheets_avg', sgr.cleansheets_avg),
        ('goals_conceded_avg', sgr.goals_conceded_avg),
        ('expected_goals_prevented_avg', sgr.expected_goals_prevented_avg)
    ) as metric(metric_key, metric_value)
    where metric.metric_value is not null
  ),
  weighted_general_metrics as (
    select
      gmr.metric_key,
      (sum(gmr.metric_value * gmr.metric_weight) / nullif(sum(gmr.metric_weight), 0))::numeric
        as metric_value
    from general_metric_rows gmr
    group by gmr.metric_key
  ),
  general_metric_map as (
    select coalesce(jsonb_object_agg(wgm.metric_key, wgm.metric_value), '{}'::jsonb) as metrics
    from weighted_general_metrics wgm
  ),
  sidelined_source_rows as (
    select
      s.fixture_id::integer as fixture_id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id
    from public.sidelined s
    join public.fixtures f
      on f.id = s.fixture_id
    cross join normalized_args na
    where na.player_id is not null
      and s.player_id = na.player_id
      and (
        (
          na.scope_mode = 'single'
          and (
            na.single_league_id is null
            or f.league_id = na.single_league_id
          )
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or f.league_id = any(na.league_ids)
          )
        )
      )
  ),
  sidelined_season_state as (
    select
      case
        when na.scope_mode <> 'single' or na.single_season_id is null then true
        when exists (
          select 1
          from sidelined_source_rows ssr
          where ssr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
  ),
  selected_sidelined_rows as (
    select ssr.*
    from sidelined_source_rows ssr
    cross join normalized_args na
    cross join sidelined_season_state sss
    where na.scope_mode <> 'single'
      or na.single_season_id is null
      or not sss.use_requested_season
      or ssr.season_id = na.single_season_id
  ),
  sidelined_aggregate as (
    select count(*)::integer as sidelined_count
    from selected_sidelined_rows
  ),
  fallback_flags as (
    select
      (
        na.scope_mode = 'single'
        and na.single_season_id is not null
        and (
          not gss.use_requested_season
          or not sss.use_requested_season
        )
      ) as used_season_fallback
    from normalized_args na
    cross join general_season_state gss
    cross join sidelined_season_state sss
  )
  select
    case
      when ga.row_count > 0 then jsonb_build_object(
        'league_id', ga.league_id,
        'season_id', ga.season_id,
        'matches_played', ga.matches_played,
        'minutes_played_avg', (gmm.metrics ->> 'minutes_played_avg')::numeric,
        'rating_avg', (gmm.metrics ->> 'rating_avg')::numeric,
        'goals_avg', (gmm.metrics ->> 'goals_avg')::numeric,
        'assists_avg', (gmm.metrics ->> 'assists_avg')::numeric,
        'saves_avg', (gmm.metrics ->> 'saves_avg')::numeric,
        'total_goals', ga.total_goals,
        'total_assists', ga.total_assists,
        'total_saves', ga.total_saves,
        'total_cleansheets', ga.total_cleansheets,
        'total_starts', coalesce(sta.total_starts, 0),
        'total_yellow_cards', ga.total_yellow_cards,
        'total_red_cards', ga.total_red_cards
      )
      else null
    end as overview,
    case
      when ga.row_count > 0 then
        gmm.metrics || jsonb_build_object(
          'league_id', ga.league_id,
          'season_id', ga.season_id,
          'matches_played', ga.matches_played,
          'total_saves', ga.total_saves,
          'total_cleansheets', ga.total_cleansheets,
          'total_starts', coalesce(sta.total_starts, 0),
          'total_yellow_cards', ga.total_yellow_cards,
          'total_red_cards', ga.total_red_cards
        )
      else null
    end as general_stats,
    case
      when ga.row_count > 0 then jsonb_build_object(
        'league_id', ga.league_id,
        'season_id', ga.season_id,
        'matches_played', ga.matches_played,
        'total_goals', ga.total_goals,
        'total_assists', ga.total_assists,
        'total_saves', ga.total_saves,
        'total_cleansheets', ga.total_cleansheets,
        'total_starts', coalesce(sta.total_starts, 0),
        'total_yellow_cards', ga.total_yellow_cards,
        'total_red_cards', ga.total_red_cards
      )
      else null
    end as season_stats,
    coalesce(sa.sidelined_count, 0)::integer as sidelined_count,
    ff.used_season_fallback,
    jsonb_build_object(
      'overview', ga.row_count = 0,
      'general_stats', ga.row_count = 0,
      'season_stats', ga.row_count = 0
    ) as missing_flags
  from general_aggregate ga
  cross join starts_aggregate sta
  cross join general_metric_map gmm
  cross join sidelined_aggregate sa
  cross join fallback_flags ff;
$$;

comment on function public.get_player_synopsis_summary(
  integer,
  text,
  integer[],
  integer,
  integer
) is
  'Read model for player synopsis summary. Returns factual overview, general stats, role-sensitive snapshot totals, and sidelined count for one player scope; labels, formatting, pros/cons copy, and UI rendering remain in TypeScript.';

grant execute on function public.get_player_synopsis_summary(integer, text, integer[], integer, integer) to anon;
grant execute on function public.get_player_synopsis_summary(integer, text, integer[], integer, integer) to authenticated;
grant execute on function public.get_player_synopsis_summary(integer, text, integer[], integer, integer) to service_role;
