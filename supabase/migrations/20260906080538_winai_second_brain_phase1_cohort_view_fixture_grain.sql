drop view if exists public.v_episode_cohorts;

-- Grain: ONE ROW PER (cohort dimensions x fixture).
-- A fixture is the independent statistical unit, so any GROUP BY over this
-- view yields correctly clustered aggregates without further work.
create view public.v_episode_cohorts
with (security_invoker = true) as
select
  -- ---- cohort dimensions (keep in GROUP BY, or fix in WHERE) --------
  ep.policy_window,
  ep.raw_model_version,
  ep.market_key,
  ep.market_family_cluster,
  ep.decision_class,
  ep.prediction_first_basis,
  ep.league_id,
  date_trunc('month', ep.decision_observed_at)::date as period_month,
  date_trunc('week',  ep.decision_observed_at)::date as period_week,

  -- ---- the independent unit -----------------------------------------
  ep.fixture_cluster_id,

  -- ---- candidate-surface scale inside this unit ---------------------
  count(*)                                            as episodes,
  count(distinct ep.underlying_event_key)             as underlying_events,
  count(distinct ep.logical_selection_key)            as logical_selections,
  count(distinct ep.bookmaker_surface_key)            as bookmaker_surfaces,
  1.0 / count(*)                                      as inverse_fixture_weight,

  -- ---- decision mix --------------------------------------------------
  count(*) filter (where ep.decision_class = 'accepted') as accepted_episodes,
  count(*) filter (where ep.decision_class = 'rejected') as rejected_episodes,
  count(*) filter (where ep.decision_class = 'skipped')  as skipped_episodes,

  -- ---- prematch aggregates ------------------------------------------
  avg(ep.decision_odds)                               as avg_decision_odds,
  avg(ep.prob_cal)                                    as avg_prob_cal,
  avg(ep.edge)                                        as avg_edge,
  avg(ep.expected_value)                              as avg_expected_value,
  avg(ep.prediction_strength_score)                   as avg_prediction_strength,
  avg(ep.sample_quality)                              as avg_sample_quality,
  avg(ep.calibration_reliability_effective)           as avg_calibration_reliability,
  bool_or(ep.price_moved_after_first_emit)            as any_price_moved,

  -- ---- POSTMATCH (aggregate only; do not feed a prematch model) ------
  count(ps.outcome)                                   as settled_episodes,
  count(*) filter (where ps.outcome = 'win')          as wins,
  count(*) filter (where ps.outcome = 'loss')         as losses,
  count(*) filter (where ps.outcome = 'void')         as voids,
  sum(ps.profit_per_unit)                             as fixture_profit_units,
  avg(ps.profit_per_unit)                             as mean_profit_per_episode
from public.prediction_episodes ep
left join public.prediction_settlements ps on ps.emission_id = ep.source_emission_id
group by 1,2,3,4,5,6,7,8,9,10;

comment on view public.v_episode_cohorts is
$$SANCTIONED / DEFAULT statistical analysis surface for prediction_episodes.

GRAIN: one row per (cohort dimensions x fixture). The fixture is the independent
statistical unit, because candidate episodes sharing a fixture also share the
football outcome that settles them (MATCH_CORNERS emits ~93 episodes per fixture
across 56 lines, 2 directions and up to 7 bookmakers). Aggregating this view
therefore yields correctly clustered statistics with no extra work.

USAGE: keep the cohort dimensions you care about in the GROUP BY, or fix them in
the WHERE. A fixture appears once per dimension combination it participates in,
so pooling across decision_class or market_key without grouping will count a
fixture more than once.

Canonical clustered ROI test over a homogeneous cohort:
  select count(*)                                                    as fixtures,
         sum(fixture_profit_units)                                   as profit_units,
         avg(fixture_profit_units)                                   as mean_per_fixture,
         avg(fixture_profit_units)
           / nullif(stddev_samp(fixture_profit_units)/sqrt(count(*)),0) as t_stat
  from public.v_episode_cohorts
  where decision_class='accepted' and market_key='MATCH_CORNERS' and settled_episodes>0;

The row-level equivalent (sum(profit)/sum(settled_episodes)) overstates
significance by roughly sqrt(episodes_per_fixture) and must not be quoted.

ENFORCEMENT: none. This is a convention. A role holding SELECT on
prediction_episodes can query the raw table directly; nothing here prevents it.
It is the documented default surface, and an analysis that bypasses it is
expected to say why.$$;

revoke all on public.v_episode_cohorts from public;
revoke all on public.v_episode_cohorts from anon, authenticated;;
