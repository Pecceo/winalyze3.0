create index if not exists idx_predictions_player_candidate_packs_lineups
  on public.lineups (fixture_id, team_id, type_id, player_id);

create index if not exists idx_predictions_player_candidate_packs_per90_scope
  on public.player_general_stats_per90 (league_id, season_id, team_id, minutes_played desc, player_id);

create index if not exists idx_predictions_player_candidate_packs_match_scope
  on public.player_stats_match (player_id, player_team_id, updated_at desc, fixture_id);

create or replace function public.get_prediction_fixture_player_packs(
  p_fixture_id integer,
  p_recent_match_limit integer default 10,
  p_prior_match_limit integer default 28
)
returns table (
  fixture_id integer,
  league_id integer,
  season_id integer,
  home_team_id integer,
  away_team_id integer,
  player_id integer,
  team_id integer,
  candidate_source text,
  is_starter boolean,
  is_goalkeeper boolean,
  position_group text,
  player_name text,
  player_image_path text,
  recent_sample_matches integer,
  prior_sample_matches integer,
  recent_expected_minutes numeric,
  prior_shots_per90 numeric,
  prior_shots_on_target_per90 numeric,
  prior_key_passes_per90 numeric,
  prior_tackles_per90 numeric,
  prior_fouls_per90 numeric,
  prior_fouls_drawn_per90 numeric,
  prior_interceptions_per90 numeric,
  prior_passes_per90 numeric,
  prior_successful_dribbles_per90 numeric,
  prior_duels_won_per90 numeric,
  prior_aerials_won_per90 numeric,
  prior_offsides_per90 numeric,
  prior_yellow_cards_per90 numeric,
  prior_saves_per90 numeric,
  prior_xg_per90 numeric,
  prior_xa_per90 numeric,
  prior_accurate_pass_pct numeric,
  recent_shots_per90 numeric,
  recent_shots_on_target_per90 numeric,
  recent_key_passes_per90 numeric,
  recent_tackles_per90 numeric,
  recent_fouls_per90 numeric,
  recent_fouls_drawn_per90 numeric,
  recent_interceptions_per90 numeric,
  recent_passes_per90 numeric,
  recent_successful_dribbles_per90 numeric,
  recent_duels_won_per90 numeric,
  recent_aerials_won_per90 numeric,
  recent_offsides_per90 numeric,
  recent_yellow_cards_per90 numeric,
  recent_saves_per90 numeric,
  recent_xg_per90 numeric,
  recent_xa_per90 numeric,
  recent_accurate_pass_pct numeric
)
language sql
stable
set search_path = public
as $$
  with limits as (
    select
      greatest(coalesce(p_recent_match_limit, 10), 1)::integer as recent_limit,
      greatest(
        coalesce(p_prior_match_limit, 28),
        greatest(coalesce(p_recent_match_limit, 10), 1)
      )::integer as prior_limit
  ),
  fixture_context as (
    select
      f.id::integer as fixture_id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      f.date as fixture_date,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id
    from public.fixtures f
    where f.id = p_fixture_id
  ),
  team_scope as (
    select
      fc.home_team_id as team_id,
      0::integer as side_order
    from fixture_context fc
    union all
    select
      fc.away_team_id as team_id,
      1::integer as side_order
    from fixture_context fc
  ),
  lineup_candidates_raw as (
    select
      l.player_id::integer as player_id,
      l.team_id::integer as team_id,
      coalesce(l.type_id, 0) = 11 as is_starter,
      p.position_id::integer as position_id,
      coalesce(
        nullif(btrim(p.display_name), ''),
        nullif(btrim(p.name), ''),
        'Player ' || l.player_id::text
      ) as player_name,
      nullif(btrim(p.image_path), '') as player_image_path
    from public.lineups l
    join fixture_context fc
      on fc.fixture_id = l.fixture_id
    join team_scope ts
      on ts.team_id = l.team_id
    left join public.players p
      on p.id = l.player_id
  ),
  lineup_presence as (
    select
      count(*) > 0 as has_any,
      coalesce(bool_or(lcr.is_starter), false) as has_starters
    from lineup_candidates_raw lcr
  ),
  lineup_candidates_ranked as (
    select
      lcr.player_id,
      lcr.team_id,
      'lineup'::text as candidate_source,
      lcr.is_starter,
      case
        when lcr.position_id in (1, 24) then true
        else false
      end as is_goalkeeper,
      case
        when lcr.position_id in (1, 24) then 'gk'
        when lcr.position_id in (2, 3, 4, 5, 6, 17, 18) then 'def'
        when lcr.position_id in (7, 8, 9, 10, 19, 20, 21) then 'mid'
        when lcr.position_id in (11, 12, 13, 14, 15, 16, 22, 23) then 'att'
        else 'unknown'
      end as position_group,
      lcr.player_name,
      lcr.player_image_path,
      ts.side_order,
      row_number() over (
        partition by lcr.team_id, lcr.player_id
        order by lcr.is_starter desc, lcr.player_id
      )::integer as dedupe_rank
    from lineup_candidates_raw lcr
    join team_scope ts
      on ts.team_id = lcr.team_id
    cross join lineup_presence lp
    where not lp.has_starters or lcr.is_starter
  ),
  lineup_candidates as (
    select
      player_id,
      team_id,
      candidate_source,
      is_starter,
      is_goalkeeper,
      position_group,
      player_name,
      player_image_path,
      side_order,
      row_number() over (
        partition by team_id
        order by is_starter desc, player_id
      )::integer as team_rank
    from lineup_candidates_ranked
    where dedupe_rank = 1
  ),
  fallback_candidates_ranked as (
    select
      ranked.player_id,
      ranked.team_id,
      'fallback'::text as candidate_source,
      false as is_starter,
      ranked.is_goalkeeper,
      ranked.position_group,
      ranked.player_name,
      ranked.player_image_path,
      ranked.side_order,
      row_number() over (
        partition by ranked.team_id
        order by ranked.minutes_played desc nulls last, ranked.player_id
      )::integer as team_rank
    from (
      select
        pgs.player_id::integer as player_id,
        pgs.team_id::integer as team_id,
        coalesce(pgs.minutes_played, 0)::numeric as minutes_played,
        case
          when p.position_id in (1, 24) or coalesce(pgs.saves_per90, 0) >= 0.35 then true
          else false
        end as is_goalkeeper,
        case
          when p.position_id in (1, 24) or coalesce(pgs.saves_per90, 0) >= 0.35 then 'gk'
          when p.position_id in (2, 3, 4, 5, 6, 17, 18) then 'def'
          when p.position_id in (7, 8, 9, 10, 19, 20, 21) then 'mid'
          when p.position_id in (11, 12, 13, 14, 15, 16, 22, 23) then 'att'
          else 'unknown'
        end as position_group,
        coalesce(
          nullif(btrim(p.display_name), ''),
          nullif(btrim(p.name), ''),
          'Player ' || pgs.player_id::text
        ) as player_name,
        nullif(btrim(p.image_path), '') as player_image_path,
        ts.side_order,
        row_number() over (
          partition by pgs.team_id, pgs.player_id
          order by pgs.minutes_played desc nulls last, pgs.player_id
        )::integer as dedupe_rank
      from public.player_general_stats_per90 pgs
      join fixture_context fc
        on fc.league_id = pgs.league_id
       and (fc.season_id is null or pgs.season_id = fc.season_id)
      join team_scope ts
        on ts.team_id = pgs.team_id
      left join public.players p
        on p.id = pgs.player_id
    ) ranked
    where ranked.dedupe_rank = 1
  ),
  selected_candidates as (
    select
      lc.player_id,
      lc.team_id,
      lc.candidate_source,
      lc.is_starter,
      lc.is_goalkeeper,
      lc.position_group,
      lc.player_name,
      lc.player_image_path,
      lc.side_order,
      lc.team_rank
    from lineup_candidates lc
    where lc.team_rank <= 11
      and exists (select 1 from lineup_candidates)
    union all
    select
      fc.player_id,
      fc.team_id,
      fc.candidate_source,
      fc.is_starter,
      fc.is_goalkeeper,
      fc.position_group,
      fc.player_name,
      fc.player_image_path,
      fc.side_order,
      fc.team_rank
    from fallback_candidates_ranked fc
    where fc.team_rank <= 8
      and not exists (select 1 from lineup_candidates)
  ),
  ranked_player_stats as (
    select
      sc.player_id,
      sc.team_id,
      psm.fixture_id::integer as historical_fixture_id,
      psm.minutes_played::numeric as minutes_played,
      psm.shots_total::numeric as shots_total,
      psm.shots_on_target::numeric as shots_on_target,
      psm.key_passes::numeric as key_passes,
      psm.tackles::numeric as tackles,
      psm.fouls::numeric as fouls,
      psm.fouls_drawn::numeric as fouls_drawn,
      psm.interceptions::numeric as interceptions,
      psm.passes::numeric as passes,
      psm.accurate_passes_percentage::numeric as accurate_passes_percentage,
      psm.successful_dribbles::numeric as successful_dribbles,
      psm.duels_won::numeric as duels_won,
      psm.aerials_won::numeric as aerials_won,
      psm.offsides::numeric as offsides,
      psm.yellow_cards::numeric as yellow_cards,
      psm.saves::numeric as saves,
      psm.expected_goals::numeric as expected_goals,
      psm.expected_assists::numeric as expected_assists,
      row_number() over (
        partition by sc.team_id, sc.player_id
        order by hist.date desc nulls last, psm.updated_at desc nulls last, psm.fixture_id desc
      )::integer as match_rank
    from selected_candidates sc
    join fixture_context fc
      on true
    join public.player_stats_match psm
      on psm.player_id = sc.player_id
     and psm.player_team_id = sc.team_id
    join public.fixtures hist
      on hist.id = psm.fixture_id
     and hist.league_id = fc.league_id
     and (fc.season_id is null or hist.season_id = fc.season_id)
     and (fc.fixture_date is null or hist.date < fc.fixture_date)
  ),
  aggregated_player_stats as (
    select
      sc.player_id,
      sc.team_id,
      count(*) filter (where rps.match_rank <= limits.recent_limit)::integer as recent_sample_matches,
      count(*) filter (where rps.match_rank <= limits.prior_limit)::integer as prior_sample_matches,
      case
        when count(*) filter (where rps.match_rank <= limits.recent_limit) = 0 then null
        else least(
          greatest(
            coalesce(
              avg(rps.minutes_played) filter (
                where rps.match_rank <= limits.recent_limit
                  and rps.minutes_played > 0
              ),
              72::numeric
            ),
            20::numeric
          ),
          90::numeric
        )
      end as recent_expected_minutes,
      sum(
        case
          when rps.match_rank <= limits.prior_limit and rps.minutes_played > 0
            then rps.minutes_played
          else 0::numeric
        end
      )::numeric as prior_minutes_total,
      sum(
        case
          when rps.match_rank <= limits.recent_limit and rps.minutes_played > 0
            then rps.minutes_played
          else 0::numeric
        end
      )::numeric as recent_minutes_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.shots_total, 0) else 0 end)::numeric as prior_shots_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.shots_on_target, 0) else 0 end)::numeric as prior_shots_on_target_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.key_passes, 0) else 0 end)::numeric as prior_key_passes_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.tackles, 0) else 0 end)::numeric as prior_tackles_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.fouls, 0) else 0 end)::numeric as prior_fouls_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.fouls_drawn, 0) else 0 end)::numeric as prior_fouls_drawn_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.interceptions, 0) else 0 end)::numeric as prior_interceptions_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.passes, 0) else 0 end)::numeric as prior_passes_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.successful_dribbles, 0) else 0 end)::numeric as prior_successful_dribbles_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.duels_won, 0) else 0 end)::numeric as prior_duels_won_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.aerials_won, 0) else 0 end)::numeric as prior_aerials_won_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.offsides, 0) else 0 end)::numeric as prior_offsides_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.yellow_cards, 0) else 0 end)::numeric as prior_yellow_cards_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.saves, 0) else 0 end)::numeric as prior_saves_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.expected_goals, 0) else 0 end)::numeric as prior_xg_total,
      sum(case when rps.match_rank <= limits.prior_limit then coalesce(rps.expected_assists, 0) else 0 end)::numeric as prior_xa_total,
      avg(rps.accurate_passes_percentage) filter (
        where rps.match_rank <= limits.prior_limit
          and rps.accurate_passes_percentage is not null
      )::numeric as prior_accurate_pass_pct,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.shots_total, 0) else 0 end)::numeric as recent_shots_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.shots_on_target, 0) else 0 end)::numeric as recent_shots_on_target_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.key_passes, 0) else 0 end)::numeric as recent_key_passes_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.tackles, 0) else 0 end)::numeric as recent_tackles_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.fouls, 0) else 0 end)::numeric as recent_fouls_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.fouls_drawn, 0) else 0 end)::numeric as recent_fouls_drawn_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.interceptions, 0) else 0 end)::numeric as recent_interceptions_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.passes, 0) else 0 end)::numeric as recent_passes_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.successful_dribbles, 0) else 0 end)::numeric as recent_successful_dribbles_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.duels_won, 0) else 0 end)::numeric as recent_duels_won_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.aerials_won, 0) else 0 end)::numeric as recent_aerials_won_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.offsides, 0) else 0 end)::numeric as recent_offsides_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.yellow_cards, 0) else 0 end)::numeric as recent_yellow_cards_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.saves, 0) else 0 end)::numeric as recent_saves_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.expected_goals, 0) else 0 end)::numeric as recent_xg_total,
      sum(case when rps.match_rank <= limits.recent_limit then coalesce(rps.expected_assists, 0) else 0 end)::numeric as recent_xa_total,
      avg(rps.accurate_passes_percentage) filter (
        where rps.match_rank <= limits.recent_limit
          and rps.accurate_passes_percentage is not null
      )::numeric as recent_accurate_pass_pct
    from selected_candidates sc
    cross join limits
    left join ranked_player_stats rps
      on rps.player_id = sc.player_id
     and rps.team_id = sc.team_id
     and rps.match_rank <= limits.prior_limit
    group by
      sc.player_id,
      sc.team_id,
      limits.recent_limit,
      limits.prior_limit
  )
  select
    fc.fixture_id,
    fc.league_id,
    fc.season_id,
    fc.home_team_id,
    fc.away_team_id,
    sc.player_id,
    sc.team_id,
    sc.candidate_source,
    sc.is_starter,
    sc.is_goalkeeper,
    sc.position_group,
    sc.player_name,
    sc.player_image_path,
    coalesce(aps.recent_sample_matches, 0)::integer as recent_sample_matches,
    coalesce(aps.prior_sample_matches, 0)::integer as prior_sample_matches,
    aps.recent_expected_minutes,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_shots_total / aps.prior_minutes_total) * 90 else null end as prior_shots_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_shots_on_target_total / aps.prior_minutes_total) * 90 else null end as prior_shots_on_target_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_key_passes_total / aps.prior_minutes_total) * 90 else null end as prior_key_passes_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_tackles_total / aps.prior_minutes_total) * 90 else null end as prior_tackles_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_fouls_total / aps.prior_minutes_total) * 90 else null end as prior_fouls_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_fouls_drawn_total / aps.prior_minutes_total) * 90 else null end as prior_fouls_drawn_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_interceptions_total / aps.prior_minutes_total) * 90 else null end as prior_interceptions_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_passes_total / aps.prior_minutes_total) * 90 else null end as prior_passes_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_successful_dribbles_total / aps.prior_minutes_total) * 90 else null end as prior_successful_dribbles_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_duels_won_total / aps.prior_minutes_total) * 90 else null end as prior_duels_won_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_aerials_won_total / aps.prior_minutes_total) * 90 else null end as prior_aerials_won_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_offsides_total / aps.prior_minutes_total) * 90 else null end as prior_offsides_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_yellow_cards_total / aps.prior_minutes_total) * 90 else null end as prior_yellow_cards_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_saves_total / aps.prior_minutes_total) * 90 else null end as prior_saves_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_xg_total / aps.prior_minutes_total) * 90 else null end as prior_xg_per90,
    case when coalesce(aps.prior_minutes_total, 0) > 0 then (aps.prior_xa_total / aps.prior_minutes_total) * 90 else null end as prior_xa_per90,
    aps.prior_accurate_pass_pct,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_shots_total / aps.recent_minutes_total) * 90 else null end as recent_shots_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_shots_on_target_total / aps.recent_minutes_total) * 90 else null end as recent_shots_on_target_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_key_passes_total / aps.recent_minutes_total) * 90 else null end as recent_key_passes_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_tackles_total / aps.recent_minutes_total) * 90 else null end as recent_tackles_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_fouls_total / aps.recent_minutes_total) * 90 else null end as recent_fouls_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_fouls_drawn_total / aps.recent_minutes_total) * 90 else null end as recent_fouls_drawn_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_interceptions_total / aps.recent_minutes_total) * 90 else null end as recent_interceptions_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_passes_total / aps.recent_minutes_total) * 90 else null end as recent_passes_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_successful_dribbles_total / aps.recent_minutes_total) * 90 else null end as recent_successful_dribbles_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_duels_won_total / aps.recent_minutes_total) * 90 else null end as recent_duels_won_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_aerials_won_total / aps.recent_minutes_total) * 90 else null end as recent_aerials_won_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_offsides_total / aps.recent_minutes_total) * 90 else null end as recent_offsides_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_yellow_cards_total / aps.recent_minutes_total) * 90 else null end as recent_yellow_cards_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_saves_total / aps.recent_minutes_total) * 90 else null end as recent_saves_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_xg_total / aps.recent_minutes_total) * 90 else null end as recent_xg_per90,
    case when coalesce(aps.recent_minutes_total, 0) > 0 then (aps.recent_xa_total / aps.recent_minutes_total) * 90 else null end as recent_xa_per90,
    aps.recent_accurate_pass_pct
  from fixture_context fc
  join selected_candidates sc
    on true
  left join aggregated_player_stats aps
    on aps.player_id = sc.player_id
   and aps.team_id = sc.team_id
  order by
    sc.side_order asc,
    sc.team_rank asc,
    sc.player_id asc;
$$;

comment on function public.get_prediction_fixture_player_packs(integer, integer, integer) is
  'Read model for leagues predictions player candidate packs. Returns lineup-or-fallback candidates plus prior/recent player features for one fixture; engine scoring, selector logic, and localized copy remain in TypeScript.';

grant execute on function public.get_prediction_fixture_player_packs(integer, integer, integer) to anon;
grant execute on function public.get_prediction_fixture_player_packs(integer, integer, integer) to authenticated;
grant execute on function public.get_prediction_fixture_player_packs(integer, integer, integer) to service_role;
