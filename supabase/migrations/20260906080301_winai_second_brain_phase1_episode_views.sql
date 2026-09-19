-- POSTMATCH view. Everything after the "-- POSTMATCH" marker below is
-- outcome data and must never be used as a prematch model feature.
create or replace view public.v_prediction_episode_outcomes
with (security_invoker = true) as
select
  ep.episode_id,
  ep.source_emission_id,
  ep.prediction_key,
  ep.policy_window,
  ep.raw_model_version,
  ep.decision_class,
  ep.decision_observed_at,
  ep.first_observed_at,
  ep.fixture_kickoff_at,
  ep.minutes_to_kickoff_derived,
  ep.decision_is_prematch,
  ep.fixture_id,
  ep.league_id,
  ep.market_key,
  ep.market_family,
  ep.scope,
  ep.side,
  ep.direction,
  ep.line,
  ep.prediction_first_basis,
  ep.prediction_first_pass,
  ep.prediction_strength_score,
  ep.sample_quality,
  ep.stability_score,
  ep.convergence_score,
  ep.empirical_hit_rate,
  ep.team_history_sample,
  ep.expected_line_margin,
  ep.prob_raw,
  ep.prob_cal,
  ep.calibration_reliability_effective,
  ep.calibration_sample_size,
  ep.decision_odds,
  ep.decision_implied_prob,
  ep.first_emit_odds,
  ep.price_moved_after_first_emit,
  ep.edge,
  ep.edge_novig,
  ep.expected_value,
  ep.confidence,
  ep.bet_score,
  ep.is_playable,
  ep.market_status,

  -- ---- independence / weighting helpers (Part J) --------------------
  ep.fixture_cluster_id,
  ep.underlying_event_key,
  ep.market_family_cluster,
  ep.logical_selection_key,
  ep.bookmaker_surface_key,
  count(*) over (partition by ep.fixture_cluster_id)    as episodes_per_fixture,
  count(*) over (partition by ep.underlying_event_key)  as episodes_per_underlying_event,
  1.0 / count(*) over (partition by ep.fixture_cluster_id)   as inverse_fixture_weight,
  1.0 / count(*) over (partition by ep.underlying_event_key) as inverse_event_weight,

  -- ============ POSTMATCH — NEVER a prematch feature ================
  ps.outcome                    as outcome,
  ps.settled_value              as actual_value,
  ps.profit_per_unit            as profit_per_unit,
  ps.odds_decimal               as settlement_odds,
  ps.home_score                 as home_score,
  ps.away_score                 as away_score,
  ps.settled_at                 as settled_at,
  e.settlement_status           as settlement_status,
  e.odds_closing                as odds_closing,
  e.closing_status              as closing_status,
  e.clv_odds_abs                as clv_odds_abs,
  e.clv_odds_pct                as clv_odds_pct,
  (e.odds_closing is not null
     and e.closing_status = 'captured_exact'
     and e.odds_at_emit is distinct from e.odds_closing) as closing_informative
from public.prediction_episodes ep
left join public.prediction_settlements ps on ps.emission_id = ep.source_emission_id
left join public.prediction_emissions   e  on e.id           = ep.source_emission_id;

comment on view public.v_prediction_episode_outcomes is
  'POSTMATCH analytical join over prediction_episodes. Columns from outcome onward (outcome, actual_value, profit_per_unit, settlement_odds, scores, settled_at, settlement_status, odds_closing, closing_status, clv_*) are post-settlement and MUST NOT be used as prematch model features. closing_informative is false where the captured close equals the emit price or was not captured exactly - CLV carries no signal on those rows. Weight helpers: inverse_fixture_weight / inverse_event_weight exist so a fixture with 90 candidate rows does not carry 90x the statistical weight of a fixture with one.';


-- Sanctioned clustered analysis surface.
create or replace view public.v_episode_cohorts
with (security_invoker = true) as
with fixture_level as (
  select
    ep.policy_window,
    ep.market_key,
    ep.market_family_cluster,
    ep.decision_class,
    ep.prediction_first_basis,
    date_trunc('month', ep.decision_observed_at)::date          as period_month,
    ep.fixture_cluster_id,
    count(*)                                                     as episodes,
    count(distinct ep.underlying_event_key)                      as underlying_events,
    count(distinct ep.logical_selection_key)                     as logical_selections,
    count(distinct ep.bookmaker_surface_key)                     as bookmaker_surfaces,
    count(ps.outcome)                                            as settled_episodes,
    count(*) filter (where ps.outcome = 'win')                   as wins,
    count(*) filter (where ps.outcome = 'loss')                  as losses,
    count(*) filter (where ps.outcome = 'void')                  as voids,
    sum(ps.profit_per_unit)                                      as fixture_profit_units,
    avg(ep.decision_odds)                                        as avg_decision_odds,
    avg(ep.prob_cal)                                             as avg_prob_cal,
    avg(ep.prediction_strength_score)                            as avg_strength
  from public.prediction_episodes ep
  left join public.prediction_settlements ps on ps.emission_id = ep.source_emission_id
  group by 1,2,3,4,5,6,7
)
select
  policy_window,
  market_key,
  market_family_cluster,
  decision_class,
  prediction_first_basis,
  period_month,

  -- scale of the candidate surface
  sum(episodes)                                        as episodes,
  count(*)                                             as independent_fixtures,
  sum(underlying_events)                               as underlying_events,
  sum(logical_selections)                              as logical_selections,
  sum(bookmaker_surfaces)                              as bookmaker_surfaces,
  round(sum(episodes)::numeric / nullif(count(*),0), 2) as avg_episodes_per_fixture,
  max(episodes)                                        as max_episodes_per_fixture,

  -- outcomes
  sum(settled_episodes)                                as settled_episodes,
  sum(wins)                                            as wins,
  sum(losses)                                          as losses,
  sum(voids)                                           as voids,
  round(sum(wins)::numeric / nullif(sum(wins)+sum(losses),0), 4) as win_rate,
  round(avg(avg_decision_odds), 3)                     as avg_decision_odds,
  round(avg(avg_prob_cal), 4)                          as avg_prob_cal,
  round(avg(avg_strength), 2)                          as avg_prediction_strength,

  -- economics: row-level (INFLATED - reported only for comparison)
  round(sum(fixture_profit_units), 2)                  as profit_units,
  round(100 * sum(fixture_profit_units) / nullif(sum(settled_episodes),0), 2) as roi_row_level_pct_inflated,

  -- economics: fixture-clustered (the number to quote)
  count(*) filter (where settled_episodes > 0)         as fixtures_with_outcome,
  round(avg(fixture_profit_units) filter (where settled_episodes > 0), 4)          as mean_profit_per_fixture,
  round(stddev_samp(fixture_profit_units) filter (where settled_episodes > 0), 4)  as sd_profit_per_fixture,
  round(
    (avg(fixture_profit_units) filter (where settled_episodes > 0)
     / nullif(stddev_samp(fixture_profit_units) filter (where settled_episodes > 0)
              / sqrt(nullif(count(*) filter (where settled_episodes > 0), 0)), 0)
    )::numeric, 3)                                     as t_stat_fixture_clustered,

  -- weighting helpers
  round(sum(1.0 / nullif(episodes,0)), 3)              as sum_inverse_fixture_weight
from fixture_level
group by 1,2,3,4,5,6;

comment on view public.v_episode_cohorts is
  'SANCTIONED / DEFAULT statistical analysis surface for prediction_episodes. It aggregates to fixture level first, then to the cohort, so that correlated candidate rows sharing one football outcome cannot inflate the sample. Quote t_stat_fixture_clustered and mean_profit_per_fixture; roi_row_level_pct_inflated is published only to show the size of the inflation. NOTE: this is a convention, not an enforcement boundary - a role with SELECT on prediction_episodes can still query the raw table directly. Nothing here prevents that; it is documented as the default surface, and analyses that bypass it are expected to justify why.';

revoke all on public.v_prediction_episode_outcomes from public;
revoke all on public.v_prediction_episode_outcomes from anon, authenticated;
revoke all on public.v_episode_cohorts from public;
revoke all on public.v_episode_cohorts from anon, authenticated;;
