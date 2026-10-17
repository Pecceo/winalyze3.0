create index if not exists idx_team_overview_fixtures_home_ft_scope
  on public.fixtures (home_team_id, league_id, season_id, date desc, id desc)
  where status = 'FT';

create index if not exists idx_team_overview_fixtures_away_ft_scope
  on public.fixtures (away_team_id, league_id, season_id, date desc, id desc)
  where status = 'FT';

create index if not exists idx_team_overview_player_general_stats_scope
  on public.player_general_stats (team_id, league_id, season_id, player_id);

create or replace function public.get_team_overview(
  p_team_id integer,
  p_scope_mode text default 'all',
  p_league_ids integer[] default null,
  p_single_league_id integer default null,
  p_single_season_id integer default null,
  p_recent_match_limit integer default 5
)
returns table (
  recent_matches jsonb,
  performance_highlights jsonb,
  leaders jsonb,
  insight_facts jsonb,
  used_season_fallback boolean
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
        when p_team_id is not null and p_team_id > 0 then p_team_id
        else null
      end as team_id,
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
      ) as league_ids,
      greatest(coalesce(p_recent_match_limit, 5), 1) as recent_match_limit
  ),
  team_scope_fixtures as (
    select
      f.id::integer as fixture_id,
      f.date as fixture_date,
      f.status as fixture_status,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id,
      f.score_home::integer as score_home,
      f.score_away::integer as score_away
    from public.fixtures f
    cross join normalized_args na
    where na.team_id is not null
      and (f.home_team_id = na.team_id or f.away_team_id = na.team_id)
      and f.status = 'FT'
      and f.date is not null
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and f.league_id = na.single_league_id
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
  match_season_state as (
    select
      case
        when na.scope_mode <> 'single' or na.single_season_id is null then false
        when exists (
          select 1
          from team_scope_fixtures tsf
          where tsf.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
  ),
  selected_match_rows as (
    select
      tsf.*,
      row_number() over (
        order by tsf.fixture_date desc nulls last, tsf.fixture_id desc
      )::integer as row_num
    from team_scope_fixtures tsf
    cross join normalized_args na
    cross join match_season_state mss
    where na.scope_mode <> 'single'
      or na.single_season_id is null
      or not mss.use_requested_season
      or tsf.season_id = na.single_season_id
  ),
  recent_match_rows as (
    select
      smr.row_num,
      smr.fixture_id,
      smr.fixture_date,
      smr.fixture_status,
      smr.league_id,
      smr.season_id,
      smr.home_team_id,
      smr.away_team_id,
      smr.score_home,
      smr.score_away,
      home_team.name as home_team_name,
      home_team.logo as home_team_logo,
      away_team.name as away_team_name,
      away_team.logo as away_team_logo
    from selected_match_rows smr
    cross join normalized_args na
    left join public.teams home_team
      on home_team.id = smr.home_team_id
    left join public.teams away_team
      on away_team.id = smr.away_team_id
    where smr.row_num <= na.recent_match_limit
  ),
  leader_source_rows as (
    select
      pgs.player_id::text as player_id,
      pgs.league_id::integer as league_id,
      pgs.season_id::integer as season_id,
      pgs.matches_played::integer as matches_played,
      pgs.total_goals::double precision as total_goals,
      pgs.total_assists::double precision as total_assists,
      pgs.rating_avg::double precision as rating_avg,
      p.name as player_name,
      p.display_name as player_display_name,
      p.image_path as player_photo
    from public.player_general_stats pgs
    left join public.players p
      on p.id = pgs.player_id
    cross join normalized_args na
    where na.team_id is not null
      and pgs.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and pgs.league_id = na.single_league_id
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
  leader_season_state as (
    select
      case
        when na.scope_mode <> 'single' or na.single_season_id is null then false
        when exists (
          select 1
          from leader_source_rows lsr
          where lsr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
  ),
  selected_leader_rows as (
    select
      lsr.*
    from leader_source_rows lsr
    cross join normalized_args na
    cross join leader_season_state lss
    where na.scope_mode <> 'single'
      or na.single_season_id is null
      or not lss.use_requested_season
      or lsr.season_id = na.single_season_id
  ),
  aggregated_leader_rows as (
    select
      slr.player_id,
      max(slr.player_name) as player_name,
      max(slr.player_display_name) as player_display_name,
      max(slr.player_photo) as player_photo,
      sum(coalesce(slr.matches_played, 0))::integer as matches_played,
      sum(coalesce(slr.total_goals, 0))::double precision as total_goals,
      sum(coalesce(slr.total_assists, 0))::double precision as total_assists,
      case
        when sum(
          case
            when slr.rating_avg is not null then greatest(coalesce(slr.matches_played, 0), 1)
            else 0
          end
        ) > 0 then
          sum(
            coalesce(slr.rating_avg, 0)
            * case
                when slr.rating_avg is not null then greatest(coalesce(slr.matches_played, 0), 1)
                else 0
              end
          )
          / sum(
            case
              when slr.rating_avg is not null then greatest(coalesce(slr.matches_played, 0), 1)
              else 0
            end
          )
        else null
      end as rating_avg
    from selected_leader_rows slr
    where slr.player_id is not null
    group by slr.player_id
  ),
  leader_items as (
    select
      1 as metric_order,
      jsonb_build_object(
        'id', goal_row.player_id,
        'name', goal_row.player_name,
        'display_name', goal_row.player_display_name,
        'photo', goal_row.player_photo,
        'metric', 'goals',
        'value', goal_row.total_goals,
        'matches_played', goal_row.matches_played
      ) as item
    from (
      select *
      from aggregated_leader_rows
      where matches_played >= 5
        and coalesce(total_goals, 0) > 0
      order by total_goals desc, player_id
      limit 1
    ) goal_row

    union all

    select
      2 as metric_order,
      jsonb_build_object(
        'id', assist_row.player_id,
        'name', assist_row.player_name,
        'display_name', assist_row.player_display_name,
        'photo', assist_row.player_photo,
        'metric', 'assists',
        'value', assist_row.total_assists,
        'matches_played', assist_row.matches_played
      ) as item
    from (
      select *
      from aggregated_leader_rows
      where matches_played >= 5
        and coalesce(total_assists, 0) > 0
      order by total_assists desc, player_id
      limit 1
    ) assist_row

    union all

    select
      3 as metric_order,
      jsonb_build_object(
        'id', rating_row.player_id,
        'name', rating_row.player_name,
        'display_name', rating_row.player_display_name,
        'photo', rating_row.player_photo,
        'metric', 'rating',
        'value', rating_row.rating_avg,
        'matches_played', rating_row.matches_played
      ) as item
    from (
      select *
      from aggregated_leader_rows
      where matches_played >= 5
        and rating_avg is not null
      order by rating_avg desc, player_id
      limit 1
    ) rating_row
  ),
  performance_source_rows as (
    select
      tgs.team_id::integer as team_id,
      tgs.season_id::integer as season_id,
      tgs.matches_played::integer as matches_played,
      tgs.avg_possession::double precision as avg_possession,
      tgs.avg_shots_for::double precision as avg_shots_for,
      tgs.avg_shots_against::double precision as avg_shots_against,
      tgs.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tgs.avg_corners_for::double precision as avg_corners_for,
      tgs.avg_fouls_for::double precision as avg_fouls_for,
      tgs.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tgs.avg_red_cards_for::double precision as avg_red_cards_for
    from public.team_general_stats tgs
    cross join normalized_args na
    where na.scope_mode = 'single'
      and na.single_league_id is not null
      and tgs.league_id = na.single_league_id
  ),
  performance_season_state as (
    select
      case
        when na.scope_mode <> 'single' or na.single_season_id is null then false
        when exists (
          select 1
          from performance_source_rows psr
          where psr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
  ),
  selected_performance_rows as (
    select
      psr.*
    from performance_source_rows psr
    cross join normalized_args na
    cross join performance_season_state pss
    where na.scope_mode = 'single'
      and (
        na.single_season_id is null
        or not pss.use_requested_season
        or psr.season_id = na.single_season_id
      )
  ),
  aggregated_performance_rows as (
    select
      spr.team_id,
      case
        when sum(case when spr.avg_possession is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_possession, 0) * case when spr.avg_possession is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_possession is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_possession,
      case
        when sum(case when spr.avg_shots_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_shots_for, 0) * case when spr.avg_shots_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_shots_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_shots_for,
      case
        when sum(case when spr.avg_shots_against is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_shots_against, 0) * case when spr.avg_shots_against is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_shots_against is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_shots_against,
      case
        when sum(case when spr.avg_shots_on_target_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_shots_on_target_for, 0) * case when spr.avg_shots_on_target_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_shots_on_target_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_shots_on_target_for,
      case
        when sum(case when spr.avg_corners_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_corners_for, 0) * case when spr.avg_corners_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_corners_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_corners_for,
      case
        when sum(case when spr.avg_fouls_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_fouls_for, 0) * case when spr.avg_fouls_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_fouls_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_fouls_for,
      case
        when sum(case when spr.avg_yellow_cards_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_yellow_cards_for, 0) * case when spr.avg_yellow_cards_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_yellow_cards_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_yellow_cards_for,
      case
        when sum(case when spr.avg_red_cards_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end) > 0 then
          sum(coalesce(spr.avg_red_cards_for, 0) * case when spr.avg_red_cards_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
          / sum(case when spr.avg_red_cards_for is not null then greatest(coalesce(spr.matches_played, 0), 1) else 0 end)
        else null
      end as avg_red_cards_for
    from selected_performance_rows spr
    group by spr.team_id
  ),
  performance_metric_rows as (
    select
      apr.team_id,
      metric.metric_key,
      metric.metric_value
    from aggregated_performance_rows apr
    cross join lateral (
      values
        ('avg_possession', apr.avg_possession),
        ('avg_shots_for', apr.avg_shots_for),
        ('avg_shots_against', apr.avg_shots_against),
        ('avg_shots_on_target_for', apr.avg_shots_on_target_for),
        ('avg_corners_for', apr.avg_corners_for),
        ('avg_fouls_for', apr.avg_fouls_for),
        ('avg_yellow_cards_for', apr.avg_yellow_cards_for),
        ('avg_red_cards_for', apr.avg_red_cards_for)
    ) as metric(metric_key, metric_value)
    where metric.metric_value is not null
  ),
  performance_ranked_rows as (
    select
      pmr.team_id,
      pmr.metric_key,
      pmr.metric_value,
      row_number() over (
        partition by pmr.metric_key
        order by pmr.metric_value desc, pmr.team_id
      )::integer as row_rank,
      count(*) over (partition by pmr.metric_key)::integer as total_teams,
      min(pmr.metric_value) over (partition by pmr.metric_key) as min_metric_value,
      max(pmr.metric_value) over (partition by pmr.metric_key) as max_metric_value
    from performance_metric_rows pmr
  ),
  performance_items as (
    select
      case prr.metric_key
        when 'avg_possession' then 1
        when 'avg_shots_for' then 2
        when 'avg_shots_against' then 3
        when 'avg_shots_on_target_for' then 4
        when 'avg_corners_for' then 5
        when 'avg_fouls_for' then 6
        when 'avg_yellow_cards_for' then 7
        when 'avg_red_cards_for' then 8
        else 999
      end as metric_order,
      jsonb_build_object(
        'key', prr.metric_key,
        'position', prr.row_rank,
        'total', prr.total_teams,
        'value', prr.metric_value,
        'direction',
        case
          when prr.row_rank <= 5 then 'top'
          else 'bottom'
        end
      ) as item
    from performance_ranked_rows prr
    cross join normalized_args na
    where prr.team_id = na.team_id
      and prr.min_metric_value <> prr.max_metric_value
      and (
        prr.row_rank <= 5
        or prr.row_rank >= greatest(prr.total_teams - 4, 1)
      )
  ),
  insight_metric_config as (
    select *
    from (
      values
        ('avg_shots_for', true, 1),
        ('avg_shots_against', false, 2),
        ('avg_shots_on_target_for', true, 3),
        ('avg_shots_on_target_against', false, 4),
        ('avg_fouls_for', false, 5),
        ('avg_fouls_against', true, 6),
        ('avg_offsides_for', true, 7),
        ('avg_offsides_against', true, 8),
        ('avg_yellow_cards_for', false, 9),
        ('avg_yellow_cards_against', true, 10),
        ('avg_saves_for', true, 11),
        ('avg_saves_against', false, 12)
    ) as config(metric_key, more_is_good, metric_order)
  ),
  insight_source_rows as (
    select
      'general'::text as context_key,
      'season'::text as window_key,
      tgs.season_id::integer as season_id,
      tgs.matches_played::integer as matches_played,
      tgs.avg_shots_for::double precision as avg_shots_for,
      tgs.avg_shots_against::double precision as avg_shots_against,
      tgs.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tgs.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tgs.avg_fouls_for::double precision as avg_fouls_for,
      tgs.avg_fouls_against::double precision as avg_fouls_against,
      tgs.avg_offsides_for::double precision as avg_offsides_for,
      tgs.avg_offsides_against::double precision as avg_offsides_against,
      tgs.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tgs.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tgs.avg_saves_for::double precision as avg_saves_for,
      tgs.avg_saves_against::double precision as avg_saves_against
    from public.team_general_stats tgs
    cross join normalized_args na
    where na.team_id is not null
      and tgs.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tgs.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tgs.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'general'::text as context_key,
      'last10'::text as window_key,
      tl10g.season_id::integer as season_id,
      coalesce(tl10g.matches_played, tl10g.total_matches)::integer as matches_played,
      tl10g.avg_shots_for::double precision as avg_shots_for,
      tl10g.avg_shots_against::double precision as avg_shots_against,
      tl10g.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tl10g.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tl10g.avg_fouls_for::double precision as avg_fouls_for,
      tl10g.avg_fouls_against::double precision as avg_fouls_against,
      tl10g.avg_offsides_for::double precision as avg_offsides_for,
      tl10g.avg_offsides_against::double precision as avg_offsides_against,
      tl10g.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tl10g.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tl10g.avg_saves_for::double precision as avg_saves_for,
      tl10g.avg_saves_against::double precision as avg_saves_against
    from public.team_last10_general_stats tl10g
    cross join normalized_args na
    where na.team_id is not null
      and tl10g.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tl10g.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tl10g.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'general'::text as context_key,
      'last5'::text as window_key,
      tl5g.season_id::integer as season_id,
      coalesce(tl5g.matches_played, tl5g.total_matches)::integer as matches_played,
      tl5g.avg_shots_for::double precision as avg_shots_for,
      tl5g.avg_shots_against::double precision as avg_shots_against,
      tl5g.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tl5g.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tl5g.avg_fouls_for::double precision as avg_fouls_for,
      tl5g.avg_fouls_against::double precision as avg_fouls_against,
      tl5g.avg_offsides_for::double precision as avg_offsides_for,
      tl5g.avg_offsides_against::double precision as avg_offsides_against,
      tl5g.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tl5g.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tl5g.avg_saves_for::double precision as avg_saves_for,
      tl5g.avg_saves_against::double precision as avg_saves_against
    from public.team_last5_general_stats tl5g
    cross join normalized_args na
    where na.team_id is not null
      and tl5g.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tl5g.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tl5g.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'home'::text as context_key,
      'season'::text as window_key,
      ths.season_id::integer as season_id,
      ths.matches_played::integer as matches_played,
      ths.avg_shots_for::double precision as avg_shots_for,
      ths.avg_shots_against::double precision as avg_shots_against,
      ths.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      ths.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      ths.avg_fouls_for::double precision as avg_fouls_for,
      ths.avg_fouls_against::double precision as avg_fouls_against,
      ths.avg_offsides_for::double precision as avg_offsides_for,
      ths.avg_offsides_against::double precision as avg_offsides_against,
      ths.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      ths.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      ths.avg_saves_for::double precision as avg_saves_for,
      ths.avg_saves_against::double precision as avg_saves_against
    from public.team_home_stats ths
    cross join normalized_args na
    where na.team_id is not null
      and ths.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and ths.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or ths.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'home'::text as context_key,
      'last10'::text as window_key,
      tl10h.season_id::integer as season_id,
      coalesce(tl10h.matches_played, tl10h.total_matches)::integer as matches_played,
      tl10h.avg_shots_for::double precision as avg_shots_for,
      tl10h.avg_shots_against::double precision as avg_shots_against,
      tl10h.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tl10h.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tl10h.avg_fouls_for::double precision as avg_fouls_for,
      tl10h.avg_fouls_against::double precision as avg_fouls_against,
      tl10h.avg_offsides_for::double precision as avg_offsides_for,
      tl10h.avg_offsides_against::double precision as avg_offsides_against,
      tl10h.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tl10h.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tl10h.avg_saves_for::double precision as avg_saves_for,
      tl10h.avg_saves_against::double precision as avg_saves_against
    from public.team_last10_home_stats tl10h
    cross join normalized_args na
    where na.team_id is not null
      and tl10h.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tl10h.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tl10h.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'home'::text as context_key,
      'last5'::text as window_key,
      tl5h.season_id::integer as season_id,
      coalesce(tl5h.matches_played, tl5h.total_matches)::integer as matches_played,
      tl5h.avg_shots_for::double precision as avg_shots_for,
      tl5h.avg_shots_against::double precision as avg_shots_against,
      tl5h.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tl5h.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tl5h.avg_fouls_for::double precision as avg_fouls_for,
      tl5h.avg_fouls_against::double precision as avg_fouls_against,
      tl5h.avg_offsides_for::double precision as avg_offsides_for,
      tl5h.avg_offsides_against::double precision as avg_offsides_against,
      tl5h.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tl5h.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tl5h.avg_saves_for::double precision as avg_saves_for,
      tl5h.avg_saves_against::double precision as avg_saves_against
    from public.team_last5_home_stats tl5h
    cross join normalized_args na
    where na.team_id is not null
      and tl5h.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tl5h.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tl5h.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'away'::text as context_key,
      'season'::text as window_key,
      tas.season_id::integer as season_id,
      tas.matches_played::integer as matches_played,
      tas.avg_shots_for::double precision as avg_shots_for,
      tas.avg_shots_against::double precision as avg_shots_against,
      tas.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tas.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tas.avg_fouls_for::double precision as avg_fouls_for,
      tas.avg_fouls_against::double precision as avg_fouls_against,
      tas.avg_offsides_for::double precision as avg_offsides_for,
      tas.avg_offsides_against::double precision as avg_offsides_against,
      tas.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tas.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tas.avg_saves_for::double precision as avg_saves_for,
      tas.avg_saves_against::double precision as avg_saves_against
    from public.team_away_stats tas
    cross join normalized_args na
    where na.team_id is not null
      and tas.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tas.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tas.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'away'::text as context_key,
      'last10'::text as window_key,
      tl10a.season_id::integer as season_id,
      coalesce(tl10a.matches_played, tl10a.total_matches)::integer as matches_played,
      tl10a.avg_shots_for::double precision as avg_shots_for,
      tl10a.avg_shots_against::double precision as avg_shots_against,
      tl10a.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tl10a.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tl10a.avg_fouls_for::double precision as avg_fouls_for,
      tl10a.avg_fouls_against::double precision as avg_fouls_against,
      tl10a.avg_offsides_for::double precision as avg_offsides_for,
      tl10a.avg_offsides_against::double precision as avg_offsides_against,
      tl10a.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tl10a.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tl10a.avg_saves_for::double precision as avg_saves_for,
      tl10a.avg_saves_against::double precision as avg_saves_against
    from public.team_last10_away_stats tl10a
    cross join normalized_args na
    where na.team_id is not null
      and tl10a.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tl10a.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tl10a.league_id = any(na.league_ids)
          )
        )
      )

    union all

    select
      'away'::text as context_key,
      'last5'::text as window_key,
      tl5a.season_id::integer as season_id,
      coalesce(tl5a.matches_played, tl5a.total_matches)::integer as matches_played,
      tl5a.avg_shots_for::double precision as avg_shots_for,
      tl5a.avg_shots_against::double precision as avg_shots_against,
      tl5a.avg_shots_on_target_for::double precision as avg_shots_on_target_for,
      tl5a.avg_shots_on_target_against::double precision as avg_shots_on_target_against,
      tl5a.avg_fouls_for::double precision as avg_fouls_for,
      tl5a.avg_fouls_against::double precision as avg_fouls_against,
      tl5a.avg_offsides_for::double precision as avg_offsides_for,
      tl5a.avg_offsides_against::double precision as avg_offsides_against,
      tl5a.avg_yellow_cards_for::double precision as avg_yellow_cards_for,
      tl5a.avg_yellow_cards_against::double precision as avg_yellow_cards_against,
      tl5a.avg_saves_for::double precision as avg_saves_for,
      tl5a.avg_saves_against::double precision as avg_saves_against
    from public.team_last5_away_stats tl5a
    cross join normalized_args na
    where na.team_id is not null
      and tl5a.team_id = na.team_id
      and (
        (
          na.scope_mode = 'single'
          and na.single_league_id is not null
          and tl5a.league_id = na.single_league_id
        )
        or (
          na.scope_mode <> 'single'
          and (
            coalesce(array_length(na.league_ids, 1), 0) = 0
            or tl5a.league_id = any(na.league_ids)
          )
        )
      )
  ),
  insight_source_state as (
    select
      scope_key.context_key,
      scope_key.window_key,
      case
        when na.scope_mode <> 'single' or na.single_season_id is null then false
        when exists (
          select 1
          from insight_source_rows isr
          where isr.context_key = scope_key.context_key
            and isr.window_key = scope_key.window_key
            and isr.season_id = na.single_season_id
        ) then true
        else false
      end as use_requested_season
    from normalized_args na
    cross join (
      values
        ('general', 'season'),
        ('general', 'last10'),
        ('general', 'last5'),
        ('home', 'season'),
        ('home', 'last10'),
        ('home', 'last5'),
        ('away', 'season'),
        ('away', 'last10'),
        ('away', 'last5')
    ) as scope_key(context_key, window_key)
  ),
  selected_insight_rows as (
    select
      isr.*
    from insight_source_rows isr
    join insight_source_state iss
      on iss.context_key = isr.context_key
     and iss.window_key = isr.window_key
    cross join normalized_args na
    where na.scope_mode <> 'single'
      or na.single_season_id is null
      or not iss.use_requested_season
      or isr.season_id = na.single_season_id
  ),
  insight_metric_rows as (
    select
      sir.context_key,
      sir.window_key,
      metric.metric_key,
      metric.metric_value,
      greatest(coalesce(sir.matches_played, 0), 1)::double precision as metric_weight
    from selected_insight_rows sir
    cross join lateral (
      values
        ('avg_shots_for', sir.avg_shots_for),
        ('avg_shots_against', sir.avg_shots_against),
        ('avg_shots_on_target_for', sir.avg_shots_on_target_for),
        ('avg_shots_on_target_against', sir.avg_shots_on_target_against),
        ('avg_fouls_for', sir.avg_fouls_for),
        ('avg_fouls_against', sir.avg_fouls_against),
        ('avg_offsides_for', sir.avg_offsides_for),
        ('avg_offsides_against', sir.avg_offsides_against),
        ('avg_yellow_cards_for', sir.avg_yellow_cards_for),
        ('avg_yellow_cards_against', sir.avg_yellow_cards_against),
        ('avg_saves_for', sir.avg_saves_for),
        ('avg_saves_against', sir.avg_saves_against)
    ) as metric(metric_key, metric_value)
    where metric.metric_value is not null
  ),
  aggregated_insight_metrics as (
    select
      imr.context_key,
      imr.window_key,
      imr.metric_key,
      sum(imr.metric_value * imr.metric_weight) / nullif(sum(imr.metric_weight), 0) as metric_value
    from insight_metric_rows imr
    group by imr.context_key, imr.window_key, imr.metric_key
  ),
  insight_items as (
    select
      case sample_metrics.context_key
        when 'general' then 1
        when 'home' then 2
        when 'away' then 3
        else 999
      end as context_order,
      imc.metric_order,
      case sample_metrics.window_key
        when 'last10' then 1
        when 'last5' then 2
        else 999
      end as period_order,
      jsonb_build_object(
        'key', season_metrics.metric_key,
        'type',
        case
          when sample_metrics.metric_value > season_metrics.metric_value then 'increase'
          else 'decrease'
        end,
        'polarity',
        case
          when (
            sample_metrics.metric_value > season_metrics.metric_value
          ) = imc.more_is_good then 'positive'
          else 'negative'
        end,
        'period', sample_metrics.window_key,
        'context', sample_metrics.context_key,
        'sample', sample_metrics.metric_value,
        'season', season_metrics.metric_value
      ) as item
    from aggregated_insight_metrics season_metrics
    join aggregated_insight_metrics sample_metrics
      on sample_metrics.context_key = season_metrics.context_key
     and sample_metrics.metric_key = season_metrics.metric_key
     and sample_metrics.window_key in ('last10', 'last5')
    join insight_metric_config imc
      on imc.metric_key = season_metrics.metric_key
    where season_metrics.window_key = 'season'
      and abs(sample_metrics.metric_value - season_metrics.metric_value) >= 2
  ),
  fallback_flags as (
    select
      (
        na.scope_mode = 'single'
        and na.single_season_id is not null
        and (
          not mss.use_requested_season
          or not lss.use_requested_season
          or not pss.use_requested_season
          or exists (
            select 1
            from insight_source_state iss
            where not iss.use_requested_season
          )
        )
      ) as used_season_fallback
    from normalized_args na
    cross join match_season_state mss
    cross join leader_season_state lss
    cross join performance_season_state pss
  )
  select
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', rmr.fixture_id,
            'date', rmr.fixture_date,
            'status', rmr.fixture_status,
            'league_id', rmr.league_id,
            'season_id', rmr.season_id,
            'home_team_id', rmr.home_team_id,
            'away_team_id', rmr.away_team_id,
            'score_home', rmr.score_home,
            'score_away', rmr.score_away,
            'home_team', jsonb_build_object(
              'id', rmr.home_team_id,
              'name', rmr.home_team_name,
              'logo', rmr.home_team_logo
            ),
            'away_team', jsonb_build_object(
              'id', rmr.away_team_id,
              'name', rmr.away_team_name,
              'logo', rmr.away_team_logo
            )
          )
          order by rmr.row_num
        )
        from recent_match_rows rmr
      ),
      '[]'::jsonb
    ) as recent_matches,
    coalesce(
      (
        select jsonb_agg(pi.item order by pi.metric_order)
        from performance_items pi
      ),
      '[]'::jsonb
    ) as performance_highlights,
    coalesce(
      (
        select jsonb_agg(li.item order by li.metric_order)
        from leader_items li
      ),
      '[]'::jsonb
    ) as leaders,
    coalesce(
      (
        select jsonb_agg(ii.item order by ii.context_order, ii.metric_order, ii.period_order)
        from insight_items ii
      ),
      '[]'::jsonb
    ) as insight_facts,
    ff.used_season_fallback
  from normalized_args na
  cross join fallback_flags ff;
$$;

comment on function public.get_team_overview(integer, text, integer[], integer, integer, integer) is
  'Read model for team overview. Returns recent finished fixtures plus performance, leader, and insight facts for one team scope; localized labels, insight copy, and UI rendering remain in TypeScript.';

grant execute on function public.get_team_overview(integer, text, integer[], integer, integer, integer) to anon;
grant execute on function public.get_team_overview(integer, text, integer[], integer, integer, integer) to authenticated;
grant execute on function public.get_team_overview(integer, text, integer[], integer, integer, integer) to service_role;
