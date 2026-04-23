create index if not exists idx_player_superpowers_pgs_scope_player
  on public.player_general_stats (league_id, season_id, player_id);

create index if not exists idx_player_superpowers_players_position
  on public.players (position_id, id);

create or replace function public.get_player_superpowers(
  p_player_id integer,
  p_league_id integer,
  p_season_id integer default null
)
returns table (
  player_id integer,
  league_id integer,
  season_id integer,
  league_name text,
  position_id integer,
  position_name text,
  metric_key text,
  value numeric,
  league_rank integer,
  euro_rank integer,
  league_sample_size integer,
  euro_sample_size integer,
  is_goalkeeper_metric boolean,
  scope text
)
language sql
stable
set search_path = public
as $$
  with player_meta as (
    select
      p.id::integer as player_id,
      p.position_id::integer as position_id,
      typ.name as position_name
    from public.players p
    left join public.type typ
      on typ.id = p.position_id
    where p.id = p_player_id
  ),
  selected_base_rows as (
    select pgs.*
    from public.player_general_stats pgs
    where pgs.player_id = p_player_id
      and pgs.league_id = p_league_id
      and (p_season_id is null or pgs.season_id = p_season_id)
  ),
  base_rows as (
    select *
    from selected_base_rows

    union all

    select pgs.*
    from public.player_general_stats pgs
    where pgs.player_id = p_player_id
      and pgs.league_id = p_league_id
      and p_season_id is not null
      and not exists (select 1 from selected_base_rows)
  ),
  base_aggregate as (
    select
      br.player_id::integer as player_id,
      p_league_id::integer as league_id,
      coalesce(p_season_id, max(br.season_id))::integer as season_id,
      coalesce(sum(coalesce(br.matches_played, 0)), 0)::integer as matches_played,
      coalesce(sum(coalesce(br.total_goals, 0)), 0)::numeric as total_goals,
      coalesce(sum(coalesce(br.total_assists, 0)), 0)::numeric as total_assists,
      (
        sum(br.shots_total_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.shots_total_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.shots_total_avg is not null),
          0
        )
      )::numeric as shots_total_avg,
      (
        sum(br.shots_on_target_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.shots_on_target_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.shots_on_target_avg is not null),
          0
        )
      )::numeric as shots_on_target_avg,
      (
        sum(br.key_passes_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.key_passes_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.key_passes_avg is not null),
          0
        )
      )::numeric as key_passes_avg,
      (
        sum(br.successful_dribbles_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.successful_dribbles_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.successful_dribbles_avg is not null),
          0
        )
      )::numeric as successful_dribbles_avg,
      (
        sum(br.fouls_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.fouls_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.fouls_avg is not null),
          0
        )
      )::numeric as fouls_avg,
      (
        sum(br.fouls_drawn_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.fouls_drawn_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.fouls_drawn_avg is not null),
          0
        )
      )::numeric as fouls_drawn_avg,
      (
        sum(br.tackles_avg * greatest(coalesce(br.matches_played, 0), 1))
          filter (where br.tackles_avg is not null)
        / nullif(
          sum(greatest(coalesce(br.matches_played, 0), 1))
            filter (where br.tackles_avg is not null),
          0
        )
      )::numeric as tackles_avg
    from base_rows br
    group by br.player_id
  ),
  base_metric_values as (
    select
      ba.player_id,
      ba.league_id,
      ba.season_id,
      metric.metric_key,
      metric.metric_value
    from base_aggregate ba
    cross join lateral (
      values
        ('total_goals', ba.total_goals),
        ('total_assists', ba.total_assists),
        ('shots_total_avg', ba.shots_total_avg),
        ('shots_on_target_avg', ba.shots_on_target_avg),
        ('key_passes_avg', ba.key_passes_avg),
        ('successful_dribbles_avg', ba.successful_dribbles_avg),
        ('fouls_avg', ba.fouls_avg),
        ('fouls_drawn_avg', ba.fouls_drawn_avg),
        ('tackles_avg', ba.tackles_avg)
    ) as metric(metric_key, metric_value)
    where metric.metric_value is not null
      and metric.metric_value > 0
  ),
  metric_keys as (
    select *
    from (
      values
        ('total_goals'),
        ('total_assists'),
        ('shots_total_avg'),
        ('shots_on_target_avg'),
        ('key_passes_avg'),
        ('successful_dribbles_avg'),
        ('fouls_avg'),
        ('fouls_drawn_avg'),
        ('tackles_avg')
    ) as metric(metric_key)
  ),
  league_metric_scope as (
    select
      mk.metric_key,
      (
        p_season_id is not null
        and exists (
          select 1
          from public.player_general_stats pgs
          join public.players candidate
            on candidate.id = pgs.player_id
          join player_meta pm
            on pm.position_id is not null
           and candidate.position_id = pm.position_id
          cross join lateral (
            values
              ('total_goals', pgs.total_goals::numeric),
              ('total_assists', pgs.total_assists::numeric),
              ('shots_total_avg', pgs.shots_total_avg::numeric),
              ('shots_on_target_avg', pgs.shots_on_target_avg::numeric),
              ('key_passes_avg', pgs.key_passes_avg::numeric),
              ('successful_dribbles_avg', pgs.successful_dribbles_avg::numeric),
              ('fouls_avg', pgs.fouls_avg::numeric),
              ('fouls_drawn_avg', pgs.fouls_drawn_avg::numeric),
              ('tackles_avg', pgs.tackles_avg::numeric)
          ) as metric(metric_key, metric_value)
          where pgs.league_id = p_league_id
            and pgs.season_id = p_season_id
            and metric.metric_key = mk.metric_key
            and metric.metric_value is not null
            and metric.metric_value > 0
        )
      ) as use_season
    from metric_keys mk
  ),
  league_candidates as (
    select
      ranked.metric_key,
      ranked.player_id,
      ranked.league_rank,
      ranked.league_sample_size
    from (
      select
        metric.metric_key,
        pgs.player_id::integer as player_id,
        row_number() over (
          partition by metric.metric_key
          order by metric.metric_value desc, pgs.player_id asc, coalesce(pgs.season_id, 0) desc, pgs.team_id asc
        )::integer as league_rank,
        count(*) over (partition by metric.metric_key)::integer as league_sample_size
      from public.player_general_stats pgs
      join public.players candidate
        on candidate.id = pgs.player_id
      join player_meta pm
        on pm.position_id is not null
       and candidate.position_id = pm.position_id
      cross join lateral (
        values
          ('total_goals', pgs.total_goals::numeric),
          ('total_assists', pgs.total_assists::numeric),
          ('shots_total_avg', pgs.shots_total_avg::numeric),
          ('shots_on_target_avg', pgs.shots_on_target_avg::numeric),
          ('key_passes_avg', pgs.key_passes_avg::numeric),
          ('successful_dribbles_avg', pgs.successful_dribbles_avg::numeric),
          ('fouls_avg', pgs.fouls_avg::numeric),
          ('fouls_drawn_avg', pgs.fouls_drawn_avg::numeric),
          ('tackles_avg', pgs.tackles_avg::numeric)
      ) as metric(metric_key, metric_value)
      join league_metric_scope lms
        on lms.metric_key = metric.metric_key
      where pgs.league_id = p_league_id
        and (not lms.use_season or pgs.season_id = p_season_id)
        and metric.metric_value is not null
        and metric.metric_value > 0
    ) ranked
  ),
  league_player_ranks as (
    select
      lc.metric_key,
      min(lc.league_rank)::integer as league_rank,
      max(lc.league_sample_size)::integer as league_sample_size
    from league_candidates lc
    where lc.player_id = p_player_id
    group by lc.metric_key
  ),
  euro_candidates as (
    select
      ranked.metric_key,
      ranked.player_id,
      ranked.euro_rank,
      ranked.euro_sample_size
    from (
      select
        metric.metric_key,
        pgs.player_id::integer as player_id,
        row_number() over (
          partition by metric.metric_key
          order by metric.metric_value desc, pgs.player_id asc, coalesce(pgs.season_id, 0) desc, pgs.team_id asc
        )::integer as euro_rank,
        count(*) over (partition by metric.metric_key)::integer as euro_sample_size
      from public.player_general_stats pgs
      join public.players candidate
        on candidate.id = pgs.player_id
      join player_meta pm
        on pm.position_id is not null
       and candidate.position_id = pm.position_id
      cross join lateral (
        values
          ('total_goals', pgs.total_goals::numeric),
          ('total_assists', pgs.total_assists::numeric),
          ('shots_total_avg', pgs.shots_total_avg::numeric),
          ('shots_on_target_avg', pgs.shots_on_target_avg::numeric),
          ('key_passes_avg', pgs.key_passes_avg::numeric),
          ('successful_dribbles_avg', pgs.successful_dribbles_avg::numeric),
          ('fouls_avg', pgs.fouls_avg::numeric),
          ('fouls_drawn_avg', pgs.fouls_drawn_avg::numeric),
          ('tackles_avg', pgs.tackles_avg::numeric)
      ) as metric(metric_key, metric_value)
      where p_league_id <> 648
        and pgs.league_id in (8, 82, 301, 384, 564)
        and metric.metric_value is not null
        and metric.metric_value > 0
    ) ranked
  ),
  euro_player_ranks as (
    select
      ec.metric_key,
      min(ec.euro_rank)::integer as euro_rank,
      max(ec.euro_sample_size)::integer as euro_sample_size
    from euro_candidates ec
    where ec.player_id = p_player_id
    group by ec.metric_key
  )
  select
    bmv.player_id,
    bmv.league_id,
    bmv.season_id,
    l.name as league_name,
    pm.position_id,
    pm.position_name,
    bmv.metric_key,
    bmv.metric_value as value,
    lpr.league_rank,
    epr.euro_rank,
    coalesce(lpr.league_sample_size, 0)::integer as league_sample_size,
    coalesce(epr.euro_sample_size, 0)::integer as euro_sample_size,
    false as is_goalkeeper_metric,
    'single'::text as scope
  from base_metric_values bmv
  join player_meta pm
    on pm.player_id = bmv.player_id
  left join public.leagues l
    on l.id = bmv.league_id
  left join league_player_ranks lpr
    on lpr.metric_key = bmv.metric_key
  left join euro_player_ranks epr
    on epr.metric_key = bmv.metric_key
  where pm.position_id is not null
    and lpr.league_rank is not null
  order by lpr.league_rank asc, bmv.metric_key asc;
$$;

comment on function public.get_player_superpowers(
  integer,
  integer,
  integer
) is 'Read model for player synopsis superpower rank facts. Returns factual metric values, league ranks, optional Top 5 Europe ranks, and sample counts; localized copy remains in TypeScript.';

grant execute on function public.get_player_superpowers(integer, integer, integer) to anon;
grant execute on function public.get_player_superpowers(integer, integer, integer) to authenticated;
grant execute on function public.get_player_superpowers(integer, integer, integer) to service_role;
