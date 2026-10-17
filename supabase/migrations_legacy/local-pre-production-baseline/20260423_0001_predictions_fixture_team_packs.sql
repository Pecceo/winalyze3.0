create index if not exists idx_predictions_fixture_team_packs_home_scope
  on public.fixtures (league_id, season_id, home_team_id, date desc, id desc);

create index if not exists idx_predictions_fixture_team_packs_away_scope
  on public.fixtures (league_id, season_id, away_team_id, date desc, id desc);

create index if not exists idx_predictions_fixture_team_packs_match_statistics_fixture
  on public.match_statistics (fixture_id);

create index if not exists idx_predictions_fixture_team_packs_referee_statistics
  on public.referee_statistics (referee_id);

create index if not exists idx_predictions_fixture_team_packs_referee_team_statistics
  on public.referee_team_statistics (referee_id, team_id);

create or replace function public.get_prediction_fixture_team_packs(
  p_fixture_id integer
)
returns table (
  fixture_id integer,
  league_id integer,
  season_id integer,
  fixture_date text,
  fixture_status text,
  home_team_id integer,
  away_team_id integer,
  home_prior_sample_matches integer,
  home_recent_sample_matches integer,
  home_prior_shots numeric,
  home_prior_shots_on_target numeric,
  home_prior_corners numeric,
  home_prior_fouls numeric,
  home_prior_offsides numeric,
  home_prior_yellow_cards numeric,
  home_prior_red_cards numeric,
  home_prior_tackles numeric,
  home_prior_xg numeric,
  home_prior_attacks numeric,
  home_prior_dangerous_attacks numeric,
  home_prior_crosses numeric,
  home_prior_possession_pct numeric,
  home_recent_shots numeric,
  home_recent_shots_on_target numeric,
  home_recent_corners numeric,
  home_recent_fouls numeric,
  home_recent_offsides numeric,
  home_recent_yellow_cards numeric,
  home_recent_red_cards numeric,
  home_recent_tackles numeric,
  home_recent_xg numeric,
  home_recent_attacks numeric,
  home_recent_dangerous_attacks numeric,
  home_recent_crosses numeric,
  home_recent_possession_pct numeric,
  away_prior_sample_matches integer,
  away_recent_sample_matches integer,
  away_prior_shots numeric,
  away_prior_shots_on_target numeric,
  away_prior_corners numeric,
  away_prior_fouls numeric,
  away_prior_offsides numeric,
  away_prior_yellow_cards numeric,
  away_prior_red_cards numeric,
  away_prior_tackles numeric,
  away_prior_xg numeric,
  away_prior_attacks numeric,
  away_prior_dangerous_attacks numeric,
  away_prior_crosses numeric,
  away_prior_possession_pct numeric,
  away_recent_shots numeric,
  away_recent_shots_on_target numeric,
  away_recent_corners numeric,
  away_recent_fouls numeric,
  away_recent_offsides numeric,
  away_recent_yellow_cards numeric,
  away_recent_red_cards numeric,
  away_recent_tackles numeric,
  away_recent_xg numeric,
  away_recent_attacks numeric,
  away_recent_dangerous_attacks numeric,
  away_recent_crosses numeric,
  away_recent_possession_pct numeric,
  referee_id integer,
  referee_matches_count integer,
  referee_base_fouls_total numeric,
  referee_base_yellow_cards_total numeric,
  referee_base_red_cards_total numeric,
  referee_team_adjusted_fouls_total numeric,
  referee_team_adjusted_yellow_cards_total numeric,
  referee_team_adjusted_red_cards_total numeric,
  home_referee_factor_fouls numeric,
  home_referee_factor_yellow_cards numeric,
  home_referee_factor_red_cards numeric,
  away_referee_factor_fouls numeric,
  away_referee_factor_yellow_cards numeric,
  away_referee_factor_red_cards numeric
)
language sql
stable
set search_path = public
as $$
  with fixture_context as (
    select
      f.id::integer as fixture_id,
      f.league_id::integer as league_id,
      f.season_id::integer as season_id,
      f.date as fixture_date,
      f.status as fixture_status,
      f.home_team_id::integer as home_team_id,
      f.away_team_id::integer as away_team_id,
      f.referee_id::integer as referee_id
    from public.fixtures f
    where f.id = p_fixture_id
  ),
  team_scope as (
    select
      fc.fixture_id,
      fc.league_id,
      fc.season_id,
      fc.fixture_date,
      pack.side,
      pack.team_id
    from fixture_context fc
    cross join lateral (
      values
        ('home'::text, fc.home_team_id),
        ('away'::text, fc.away_team_id)
    ) as pack(side, team_id)
  ),
  ranked_historical_fixtures as (
    select
      ts.side,
      ts.team_id,
      hist.id::integer as historical_fixture_id,
      row_number() over (
        partition by ts.side
        order by hist.date desc nulls last, hist.id desc
      )::integer as fixture_rank,
      case
        when hist.home_team_id = ts.team_id then 'home'
        else 'away'
      end as historical_side
    from team_scope ts
    join public.fixtures hist
      on hist.league_id = ts.league_id
     and (ts.season_id is null or hist.season_id = ts.season_id)
     and (ts.fixture_date is null or hist.date < ts.fixture_date)
     and (hist.home_team_id = ts.team_id or hist.away_team_id = ts.team_id)
  ),
  limited_historical_fixtures as (
    select *
    from ranked_historical_fixtures
    where fixture_rank <= 32
  ),
  historical_stats as (
    select
      lhf.side,
      lhf.fixture_rank,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.shots_home
          else ms.shots_away
        end,
        0
      )::numeric as shots,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.shots_on_target_home
          else ms.shots_on_target_away
        end,
        0
      )::numeric as shots_on_target,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.corners_home
          else ms.corners_away
        end,
        0
      )::numeric as corners,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.fouls_home
          else ms.fouls_away
        end,
        0
      )::numeric as fouls,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.offsides_home
          else ms.offsides_away
        end,
        0
      )::numeric as offsides,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.yellow_cards_home
          else ms.yellow_cards_away
        end,
        0
      )::numeric as yellow_cards,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.red_cards_home
          else ms.red_cards_away
        end,
        0
      )::numeric as red_cards,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.tackles_home
          else ms.tackles_away
        end,
        0
      )::numeric as tackles,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.expected_goals_home
          else ms.expected_goals_away
        end,
        0
      )::numeric as xg,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.attacks_home
          else ms.attacks_away
        end,
        0
      )::numeric as attacks,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.dangerous_attacks_home
          else ms.dangerous_attacks_away
        end,
        0
      )::numeric as dangerous_attacks,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.total_crosses_home
          else ms.total_crosses_away
        end,
        0
      )::numeric as crosses,
      coalesce(
        case
          when lhf.historical_side = 'home' then ms.possession_home
          else ms.possession_away
        end,
        0
      )::numeric as possession_pct
    from limited_historical_fixtures lhf
    join public.match_statistics ms
      on ms.fixture_id = lhf.historical_fixture_id
  ),
  team_aggregates as (
    select
      hs.side,
      count(*) filter (where hs.fixture_rank <= 32)::integer as prior_sample_matches,
      count(*) filter (where hs.fixture_rank <= 12)::integer as recent_sample_matches,
      (
        sum(hs.shots) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_shots,
      (
        sum(hs.shots_on_target) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_shots_on_target,
      (
        sum(hs.corners) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_corners,
      (
        sum(hs.fouls) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_fouls,
      (
        sum(hs.offsides) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_offsides,
      (
        sum(hs.yellow_cards) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_yellow_cards,
      (
        sum(hs.red_cards) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_red_cards,
      (
        sum(hs.tackles) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_tackles,
      (
        sum(hs.xg) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_xg,
      (
        sum(hs.attacks) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_attacks,
      (
        sum(hs.dangerous_attacks) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_dangerous_attacks,
      (
        sum(hs.crosses) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_crosses,
      (
        sum(hs.possession_pct) filter (where hs.fixture_rank <= 32)
        / nullif(count(*) filter (where hs.fixture_rank <= 32), 0)
      )::numeric as prior_possession_pct,
      (
        sum(hs.shots) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_shots,
      (
        sum(hs.shots_on_target) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_shots_on_target,
      (
        sum(hs.corners) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_corners,
      (
        sum(hs.fouls) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_fouls,
      (
        sum(hs.offsides) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_offsides,
      (
        sum(hs.yellow_cards) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_yellow_cards,
      (
        sum(hs.red_cards) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_red_cards,
      (
        sum(hs.tackles) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_tackles,
      (
        sum(hs.xg) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_xg,
      (
        sum(hs.attacks) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_attacks,
      (
        sum(hs.dangerous_attacks) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_dangerous_attacks,
      (
        sum(hs.crosses) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_crosses,
      (
        sum(hs.possession_pct) filter (where hs.fixture_rank <= 12)
        / nullif(count(*) filter (where hs.fixture_rank <= 12), 0)
      )::numeric as recent_possession_pct
    from historical_stats hs
    group by hs.side
  ),
  home_team_pack as (
    select *
    from team_aggregates
    where side = 'home'
  ),
  away_team_pack as (
    select *
    from team_aggregates
    where side = 'away'
  ),
  referee_base as (
    select
      fc.referee_id,
      greatest(coalesce(rs.matches_count, 0), 0)::integer as matches_count,
      rs.avg_fouls_per_match::numeric as base_fouls_total,
      rs.avg_yellow_cards_per_match::numeric as base_yellow_cards_total,
      rs.avg_red_cards_per_match::numeric as base_red_cards_total
    from fixture_context fc
    left join public.referee_statistics rs
      on rs.referee_id = fc.referee_id
  ),
  referee_team_rows as (
    select
      ts.side,
      rts.avg_fouls_total::numeric as avg_fouls_total,
      rts.avg_yellow_cards_total::numeric as avg_yellow_cards_total,
      rts.avg_red_cards_total::numeric as avg_red_cards_total
    from team_scope ts
    left join fixture_context fc
      on true
    left join public.referee_team_statistics rts
      on rts.referee_id = fc.referee_id
     and rts.team_id = ts.team_id
  ),
  referee_team_factors as (
    select
      rtr.side,
      case
        when rb.base_fouls_total is not null
         and rb.base_fouls_total > 0
         and rtr.avg_fouls_total is not null
          then least(greatest(rtr.avg_fouls_total / rb.base_fouls_total, 0.8), 1.25)
        else 1::numeric
      end as fouls_factor,
      case
        when rb.base_yellow_cards_total is not null
         and rb.base_yellow_cards_total > 0
         and rtr.avg_yellow_cards_total is not null
          then least(greatest(rtr.avg_yellow_cards_total / rb.base_yellow_cards_total, 0.8), 1.25)
        else 1::numeric
      end as yellow_cards_factor,
      case
        when rb.base_red_cards_total is not null
         and rb.base_red_cards_total > 0
         and rtr.avg_red_cards_total is not null
          then least(greatest(rtr.avg_red_cards_total / rb.base_red_cards_total, 0.7), 1.35)
        else 1::numeric
      end as red_cards_factor
    from referee_team_rows rtr
    cross join referee_base rb
  ),
  referee_pack as (
    select
      rb.referee_id,
      rb.matches_count,
      rb.base_fouls_total,
      rb.base_yellow_cards_total,
      rb.base_red_cards_total,
      coalesce(
        avg(rtr.avg_fouls_total) filter (where rtr.avg_fouls_total is not null),
        rb.base_fouls_total
      )::numeric as team_adjusted_fouls_total,
      coalesce(
        avg(rtr.avg_yellow_cards_total) filter (where rtr.avg_yellow_cards_total is not null),
        rb.base_yellow_cards_total
      )::numeric as team_adjusted_yellow_cards_total,
      coalesce(
        avg(rtr.avg_red_cards_total) filter (where rtr.avg_red_cards_total is not null),
        rb.base_red_cards_total
      )::numeric as team_adjusted_red_cards_total
    from referee_base rb
    left join referee_team_rows rtr
      on true
    group by
      rb.referee_id,
      rb.matches_count,
      rb.base_fouls_total,
      rb.base_yellow_cards_total,
      rb.base_red_cards_total
  )
  select
    fc.fixture_id,
    fc.league_id,
    fc.season_id,
    fc.fixture_date::text as fixture_date,
    fc.fixture_status,
    fc.home_team_id,
    fc.away_team_id,
    coalesce(htp.prior_sample_matches, 0)::integer as home_prior_sample_matches,
    coalesce(htp.recent_sample_matches, 0)::integer as home_recent_sample_matches,
    htp.prior_shots as home_prior_shots,
    htp.prior_shots_on_target as home_prior_shots_on_target,
    htp.prior_corners as home_prior_corners,
    htp.prior_fouls as home_prior_fouls,
    htp.prior_offsides as home_prior_offsides,
    htp.prior_yellow_cards as home_prior_yellow_cards,
    htp.prior_red_cards as home_prior_red_cards,
    htp.prior_tackles as home_prior_tackles,
    htp.prior_xg as home_prior_xg,
    htp.prior_attacks as home_prior_attacks,
    htp.prior_dangerous_attacks as home_prior_dangerous_attacks,
    htp.prior_crosses as home_prior_crosses,
    htp.prior_possession_pct as home_prior_possession_pct,
    htp.recent_shots as home_recent_shots,
    htp.recent_shots_on_target as home_recent_shots_on_target,
    htp.recent_corners as home_recent_corners,
    htp.recent_fouls as home_recent_fouls,
    htp.recent_offsides as home_recent_offsides,
    htp.recent_yellow_cards as home_recent_yellow_cards,
    htp.recent_red_cards as home_recent_red_cards,
    htp.recent_tackles as home_recent_tackles,
    htp.recent_xg as home_recent_xg,
    htp.recent_attacks as home_recent_attacks,
    htp.recent_dangerous_attacks as home_recent_dangerous_attacks,
    htp.recent_crosses as home_recent_crosses,
    htp.recent_possession_pct as home_recent_possession_pct,
    coalesce(atp.prior_sample_matches, 0)::integer as away_prior_sample_matches,
    coalesce(atp.recent_sample_matches, 0)::integer as away_recent_sample_matches,
    atp.prior_shots as away_prior_shots,
    atp.prior_shots_on_target as away_prior_shots_on_target,
    atp.prior_corners as away_prior_corners,
    atp.prior_fouls as away_prior_fouls,
    atp.prior_offsides as away_prior_offsides,
    atp.prior_yellow_cards as away_prior_yellow_cards,
    atp.prior_red_cards as away_prior_red_cards,
    atp.prior_tackles as away_prior_tackles,
    atp.prior_xg as away_prior_xg,
    atp.prior_attacks as away_prior_attacks,
    atp.prior_dangerous_attacks as away_prior_dangerous_attacks,
    atp.prior_crosses as away_prior_crosses,
    atp.prior_possession_pct as away_prior_possession_pct,
    atp.recent_shots as away_recent_shots,
    atp.recent_shots_on_target as away_recent_shots_on_target,
    atp.recent_corners as away_recent_corners,
    atp.recent_fouls as away_recent_fouls,
    atp.recent_offsides as away_recent_offsides,
    atp.recent_yellow_cards as away_recent_yellow_cards,
    atp.recent_red_cards as away_recent_red_cards,
    atp.recent_tackles as away_recent_tackles,
    atp.recent_xg as away_recent_xg,
    atp.recent_attacks as away_recent_attacks,
    atp.recent_dangerous_attacks as away_recent_dangerous_attacks,
    atp.recent_crosses as away_recent_crosses,
    atp.recent_possession_pct as away_recent_possession_pct,
    rp.referee_id,
    rp.matches_count::integer as referee_matches_count,
    rp.base_fouls_total as referee_base_fouls_total,
    rp.base_yellow_cards_total as referee_base_yellow_cards_total,
    rp.base_red_cards_total as referee_base_red_cards_total,
    rp.team_adjusted_fouls_total as referee_team_adjusted_fouls_total,
    rp.team_adjusted_yellow_cards_total as referee_team_adjusted_yellow_cards_total,
    rp.team_adjusted_red_cards_total as referee_team_adjusted_red_cards_total,
    coalesce(home_rtf.fouls_factor, 1::numeric) as home_referee_factor_fouls,
    coalesce(home_rtf.yellow_cards_factor, 1::numeric) as home_referee_factor_yellow_cards,
    coalesce(home_rtf.red_cards_factor, 1::numeric) as home_referee_factor_red_cards,
    coalesce(away_rtf.fouls_factor, 1::numeric) as away_referee_factor_fouls,
    coalesce(away_rtf.yellow_cards_factor, 1::numeric) as away_referee_factor_yellow_cards,
    coalesce(away_rtf.red_cards_factor, 1::numeric) as away_referee_factor_red_cards
  from fixture_context fc
  left join home_team_pack htp
    on true
  left join away_team_pack atp
    on true
  left join referee_pack rp
    on true
  left join referee_team_factors home_rtf
    on home_rtf.side = 'home'
  left join referee_team_factors away_rtf
    on away_rtf.side = 'away';
$$;

comment on function public.get_prediction_fixture_team_packs(integer) is
  'Read model for leagues predictions fixture team packs. Returns fixture context, home/away prior and recent team-side averages, plus referee summary/factors; player packs, scoring, and localized copy remain in TypeScript.';

grant execute on function public.get_prediction_fixture_team_packs(integer) to anon;
grant execute on function public.get_prediction_fixture_team_packs(integer) to authenticated;
grant execute on function public.get_prediction_fixture_team_packs(integer) to service_role;
