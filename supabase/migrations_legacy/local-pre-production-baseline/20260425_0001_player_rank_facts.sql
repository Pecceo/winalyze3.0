create index if not exists idx_player_rank_facts_general_scope
  on public.player_general_stats (league_id, season_id, player_id);

create index if not exists idx_player_rank_facts_general_per90_scope
  on public.player_general_stats_per90 (league_id, season_id, player_id);

create index if not exists idx_player_rank_facts_home_scope
  on public.player_home_stats (league_id, season_id, player_id);

create index if not exists idx_player_rank_facts_home_per90_scope
  on public.player_home_stats_per90 (league_id, season_id, player_id);

create index if not exists idx_player_rank_facts_away_scope
  on public.player_away_stats (league_id, season_id, player_id);

create index if not exists idx_player_rank_facts_away_per90_scope
  on public.player_away_stats_per90 (league_id, season_id, player_id);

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
  suffix text;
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

  suffix := case when p_per90 then '_per90' else '_avg' end;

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

  return query execute format(
    $sql$
      with metric_config as (
        select
          (metric.ui_base || %L)::text as metric_key,
          (metric.db_base || %L)::text as column_key,
          metric.direction::text as direction,
          metric.is_goalkeeper_metric::boolean as is_goalkeeper_metric
        from (
          values
            ('shots_total', 'shots_total', 'higher', false),
            ('shots_on_target', 'shots_on_target', 'higher', false),
            ('shots_off_target', 'shots_off_target', 'higher', false),
            ('key_passes', 'key_passes', 'higher', false),
            ('accurate_passes', 'accurate_passes', 'higher', false),
            ('accurate_passes_percentage', 'accurate_passes_percentage', 'higher', false),
            ('passes', 'passes', 'higher', false),
            ('passes_in_final_third', 'passes_in_final_third', 'higher', false),
            ('dribble_attemps', 'dribble_attempts', 'higher', false),
            ('successful_dribbles', 'successful_dribbles', 'higher', false),
            ('dribbled_past', 'dribbled_past', 'lower', false),
            ('interceptions', 'interceptions', 'higher', false),
            ('tackles', 'tackles', 'higher', false),
            ('tackles_won', 'tackles_won', 'higher', false),
            ('tackles_won_percentage', 'tackles_won_percentage', 'higher', false),
            ('total_duels', 'total_duels', 'higher', false),
            ('duels_won', 'duels_won', 'higher', false),
            ('duels_lost', 'duels_lost', 'lower', false),
            ('areals_won', 'aerials_won', 'higher', false),
            ('areals_lost', 'aerials_lost', 'lower', false),
            ('areals_won_percentage', 'aerials_won_percentage', 'higher', false),
            ('fouls', 'fouls', 'lower', false),
            ('fouls_drawn', 'fouls_drawn', 'higher', false),
            ('long_balls', 'long_balls', 'higher', false),
            ('long_balls_won', 'long_balls_won', 'higher', false),
            ('long_balls_percentage', 'long_balls_won_percentage', 'higher', false),
            ('backward_passes', 'backward_passes', 'lower', false),
            ('possession_lost', 'possession_lost', 'lower', false),
            ('ball_recovery', 'ball_recovery', 'higher', false),
            ('saves', 'saves', 'higher', true)
        ) as metric(ui_base, db_base, direction, is_goalkeeper_metric)
        where (not metric.is_goalkeeper_metric or $5)
      ),
      league_rows as (
        select stats.*
        from public.%I stats
        where stats.league_id = $1
      ),
      metric_scope as (
        select
          mc.metric_key,
          mc.column_key,
          mc.direction,
          mc.is_goalkeeper_metric,
          (
            $2 is not null
            and exists (
              select 1
              from league_rows lr
              where lr.season_id = $2
                and (to_jsonb(lr) ->> mc.column_key) is not null
                and (
                  mc.direction = 'lower'
                  or coalesce(nullif(to_jsonb(lr) ->> mc.column_key, '')::numeric, 0) > 0
                )
            )
          ) as use_season
        from metric_config mc
      ),
      ranked as (
        select
          scoped.player_id,
          scoped.league_id,
          scoped.season_id,
          scoped.metric_key,
          scoped.metric_value,
          scoped.direction,
          scoped.is_goalkeeper_metric,
          row_number() over (
            partition by scoped.metric_key
            order by
              case when scoped.direction = 'higher' then scoped.metric_value end desc nulls last,
              case when scoped.direction = 'lower' then scoped.metric_value end asc nulls last,
              scoped.player_id asc,
              coalesce(scoped.season_id, 0) desc,
              scoped.team_id asc
          )::integer as metric_rank,
          count(*) over (partition by scoped.metric_key)::integer as metric_sample_size
        from (
          select
            lr.player_id::integer as player_id,
            lr.league_id::integer as league_id,
            lr.season_id::integer as season_id,
            lr.team_id::integer as team_id,
            ms.metric_key,
            nullif(to_jsonb(lr) ->> ms.column_key, '')::numeric as metric_value,
            ms.direction,
            ms.is_goalkeeper_metric
          from league_rows lr
          join metric_scope ms
            on (not ms.use_season or lr.season_id = $2)
        ) scoped
        where scoped.metric_value is not null
          and (scoped.direction = 'lower' or scoped.metric_value > 0)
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
    suffix,
    suffix,
    source_table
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
) is 'Shared read model for player metric rank facts. Returns factual top-N rank data for whitelisted player statistics metrics; localization and UI highlighting remain in TypeScript.';

grant execute on function public.get_player_rank_facts(integer, integer, integer, text, boolean, boolean, integer) to anon;
grant execute on function public.get_player_rank_facts(integer, integer, integer, text, boolean, boolean, integer) to authenticated;
grant execute on function public.get_player_rank_facts(integer, integer, integer, text, boolean, boolean, integer) to service_role;
