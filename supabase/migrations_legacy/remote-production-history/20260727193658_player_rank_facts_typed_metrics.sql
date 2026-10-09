create or replace function public.get_player_rank_facts(
  p_player_id integer,
  p_league_id integer,
  p_season_id integer default null,
  p_filter text default 'all',
  p_per90 boolean default false,
  p_is_goalkeeper boolean default false,
  p_top_limit integer default 20
)
returns table (
  player_id integer,
  league_id integer,
  season_id integer,
  metric_key text,
  value numeric,
  rank integer,
  sample_size integer,
  is_goalkeeper_metric boolean,
  direction text,
  scope text
)
language plpgsql
stable
set search_path = public
as $$
declare
  source_table text;
  metric_values text;
begin
  if p_player_id is null or p_player_id <= 0 then
    return;
  end if;

  if p_league_id is null or p_league_id <= 0 then
    return;
  end if;

  if coalesce(p_top_limit, 0) <= 0 then
    return;
  end if;

  source_table := case
    when p_filter = 'home' and p_per90 then 'player_home_stats_per90'
    when p_filter = 'home' then 'player_home_stats'
    when p_filter = 'away' and p_per90 then 'player_away_stats_per90'
    when p_filter = 'away' then 'player_away_stats'
    when p_filter = 'all' and p_per90 then 'player_general_stats_per90'
    when p_filter = 'all' then 'player_general_stats'
    else null
  end;

  if source_table is null then
    return;
  end if;

  if p_per90 then
    metric_values := $values$
      ('shots_total_per90', stats.shots_total_per90, 'higher', false),
      ('shots_on_target_per90', stats.shots_on_target_per90, 'higher', false),
      ('shots_off_target_per90', stats.shots_off_target_per90, 'higher', false),
      ('key_passes_per90', stats.key_passes_per90, 'higher', false),
      ('accurate_passes_per90', stats.accurate_passes_per90, 'higher', false),
      ('accurate_passes_percentage_per90', stats.accurate_passes_percentage_per90, 'higher', false),
      ('passes_per90', stats.passes_per90, 'higher', false),
      ('passes_in_final_third_per90', stats.passes_in_final_third_per90, 'higher', false),
      ('dribble_attempts_per90', stats.dribble_attempts_per90, 'higher', false),
      ('successful_dribbles_per90', stats.successful_dribbles_per90, 'higher', false),
      ('dribbled_past_per90', stats.dribbled_past_per90, 'lower', false),
      ('interceptions_per90', stats.interceptions_per90, 'higher', false),
      ('tackles_per90', stats.tackles_per90, 'higher', false),
      ('tackles_won_per90', stats.tackles_won_per90, 'higher', false),
      ('tackles_won_percentage_per90', stats.tackles_won_percentage_per90, 'higher', false),
      ('total_duels_per90', stats.total_duels_per90, 'higher', false),
      ('duels_won_per90', stats.duels_won_per90, 'higher', false),
      ('duels_lost_per90', stats.duels_lost_per90, 'lower', false),
      ('aerials_won_per90', stats.aerials_won_per90, 'higher', false),
      ('aerials_lost_per90', stats.aerials_lost_per90, 'lower', false),
      ('aerials_won_percentage_per90', stats.aerials_won_percentage_per90, 'higher', false),
      ('fouls_per90', stats.fouls_per90, 'lower', false),
      ('fouls_drawn_per90', stats.fouls_drawn_per90, 'higher', false),
      ('long_balls_per90', stats.long_balls_per90, 'higher', false),
      ('long_balls_won_per90', stats.long_balls_won_per90, 'higher', false),
      ('long_balls_won_percentage_per90', stats.long_balls_won_percentage_per90, 'higher', false),
      ('backward_passes_per90', stats.backward_passes_per90, 'lower', false),
      ('possession_lost_per90', stats.possession_lost_per90, 'lower', false),
      ('ball_recovery_per90', stats.ball_recovery_per90, 'higher', false),
      ('saves_per90', stats.saves_per90, 'higher', true)
    $values$;
  else
    metric_values := $values$
      ('shots_total_avg', stats.shots_total_avg, 'higher', false),
      ('shots_on_target_avg', stats.shots_on_target_avg, 'higher', false),
      ('shots_off_target_avg', stats.shots_off_target_avg, 'higher', false),
      ('key_passes_avg', stats.key_passes_avg, 'higher', false),
      ('accurate_passes_avg', stats.accurate_passes_avg, 'higher', false),
      ('accurate_passes_percentage_avg', stats.accurate_passes_percentage_avg, 'higher', false),
      ('passes_avg', stats.passes_avg, 'higher', false),
      ('passes_in_final_third_avg', stats.passes_in_final_third_avg, 'higher', false),
      ('dribble_attempts_avg', stats.dribble_attempts_avg, 'higher', false),
      ('successful_dribbles_avg', stats.successful_dribbles_avg, 'higher', false),
      ('dribbled_past_avg', stats.dribbled_past_avg, 'lower', false),
      ('interceptions_avg', stats.interceptions_avg, 'higher', false),
      ('tackles_avg', stats.tackles_avg, 'higher', false),
      ('tackles_won_avg', stats.tackles_won_avg, 'higher', false),
      ('tackles_won_percentage_avg', stats.tackles_won_percentage_avg, 'higher', false),
      ('total_duels_avg', stats.total_duels_avg, 'higher', false),
      ('duels_won_avg', stats.duels_won_avg, 'higher', false),
      ('duels_lost_avg', stats.duels_lost_avg, 'lower', false),
      ('aerials_won_avg', stats.aerials_won_avg, 'higher', false),
      ('aerials_lost_avg', stats.aerials_lost_avg, 'lower', false),
      ('aerials_won_percentage_avg', stats.aerials_won_percentage_avg, 'higher', false),
      ('fouls_avg', stats.fouls_avg, 'lower', false),
      ('fouls_drawn_avg', stats.fouls_drawn_avg, 'higher', false),
      ('long_balls_avg', stats.long_balls_avg, 'higher', false),
      ('long_balls_won_avg', stats.long_balls_won_avg, 'higher', false),
      ('long_balls_won_percentage_avg', stats.long_balls_won_percentage_avg, 'higher', false),
      ('backward_passes_avg', stats.backward_passes_avg, 'lower', false),
      ('possession_lost_avg', stats.possession_lost_avg, 'lower', false),
      ('ball_recovery_avg', stats.ball_recovery_avg, 'higher', false),
      ('saves_avg', stats.saves_avg, 'higher', true)
    $values$;
  end if;

  return query execute format(
    $sql$
      with ranked as (
        select
          stats.player_id::integer as player_id,
          stats.league_id::integer as league_id,
          stats.season_id::integer as season_id,
          metric.metric_key::text as metric_key,
          metric.metric_value::numeric as metric_value,
          metric.direction::text as direction,
          metric.is_goalkeeper_metric::boolean as is_goalkeeper_metric,
          row_number() over (
            partition by metric.metric_key
            order by
              case when metric.direction = 'higher' then metric.metric_value end desc nulls last,
              case when metric.direction = 'lower' then metric.metric_value end asc nulls last,
              stats.player_id asc,
              coalesce(stats.season_id, 0) desc,
              stats.team_id asc
          )::integer as metric_rank,
          count(*) over (partition by metric.metric_key)::integer as metric_sample_size
        from public.%I stats
        cross join lateral (
          values %s
        ) metric(metric_key, metric_value, direction, is_goalkeeper_metric)
        where stats.league_id = $1
          and ($2 is null or stats.season_id = $2)
          and (not metric.is_goalkeeper_metric or $5)
          and metric.metric_value is not null
          and (metric.direction = 'lower' or metric.metric_value > 0)
      )
      select
        ranked.player_id,
        ranked.league_id,
        ranked.season_id,
        ranked.metric_key,
        ranked.metric_value as value,
        ranked.metric_rank as rank,
        ranked.metric_sample_size as sample_size,
        ranked.is_goalkeeper_metric,
        ranked.direction,
        'single'::text as scope
      from ranked
      where ranked.player_id = $3
        and ranked.metric_rank <= $4
      order by ranked.metric_rank asc, ranked.metric_key asc;
    $sql$,
    source_table,
    metric_values
  )
  using p_league_id, p_season_id, p_player_id, p_top_limit, p_is_goalkeeper;
end;
$$;

comment on function public.get_player_rank_facts(
  integer,
  integer,
  integer,
  text,
  boolean,
  boolean,
  integer
) is 'Typed exact-season read model for player top-N metric rank facts without JSON row expansion.';

grant execute on function public.get_player_rank_facts(
  integer,
  integer,
  integer,
  text,
  boolean,
  boolean,
  integer
) to anon;
grant execute on function public.get_player_rank_facts(
  integer,
  integer,
  integer,
  text,
  boolean,
  boolean,
  integer
) to authenticated;
grant execute on function public.get_player_rank_facts(
  integer,
  integer,
  integer,
  text,
  boolean,
  boolean,
  integer
) to service_role;;
