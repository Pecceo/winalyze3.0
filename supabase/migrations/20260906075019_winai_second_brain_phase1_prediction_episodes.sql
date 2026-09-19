create table if not exists public.prediction_episodes (
  episode_id                      bigserial primary key,
  source_emission_id              bigint      not null,
  prediction_key                  text        not null,
  episode_contract                text        not null default 'winai_episode_v1',
  policy_window                   text        not null,
  raw_model_version               text        not null,
  gate_version                    text,
  decision_version                text,
  market_registry_version         text,
  calibration_run_id_used         bigint,
  decision_observed_at            timestamptz not null,
  first_observed_at               timestamptz,
  source_last_updated_at          timestamptz,
  fixture_kickoff_at              timestamptz,
  kickoff_time_provenance         text        not null default 'fixtures_date_at_materialization',
  minutes_to_kickoff_derived      integer,
  minutes_to_kickoff_stored       integer,
  decision_is_prematch            boolean     not null,
  fixture_id                      integer     not null,
  league_id                       integer,
  market_id                       integer,
  market_key                      text        not null,
  market_family                   text,
  scope                           text,
  side                            text,
  entity_id                       bigint,
  team_id                         bigint,
  bookmaker_id                    integer,
  selection_key                   text,
  direction                       text,
  line                            numeric,
  line_key                        text,
  total                           numeric,
  handicap                        numeric,
  fixture_cluster_id              integer     not null,
  underlying_event_key            text        not null,
  market_family_cluster           text        not null,
  logical_selection_key           text        not null,
  bookmaker_surface_key           text        not null,
  expected                        numeric,
  expected_match_stat             numeric,
  expected_home_stat              numeric,
  expected_away_stat              numeric,
  expected_player_stat            numeric,
  used_lambda                     numeric,
  lambda_home                     numeric,
  lambda_away                     numeric,
  lambda_total                    numeric,
  prob_raw                        numeric,
  prob_cal                        numeric,
  p_win                           numeric,
  p_loss                          numeric,
  p_push                          numeric,
  probability_source              text,
  prediction_first_basis          text,
  prediction_first_pass           boolean,
  prediction_strength_score       numeric,
  empirical_hit_rate              numeric,
  venue_hit_rate                  numeric,
  recent_hit_rate                 numeric,
  opponent_concession_hit_rate    numeric,
  team_history_sample             numeric,
  team_history_effective          numeric,
  team_history_vmr                numeric,
  sample_quality                  numeric,
  stability_score                 numeric,
  convergence_score               numeric,
  signals_available               integer,
  signals_confirming              integer,
  signals_diverging               integer,
  expected_line_margin            numeric,
  player_history_hit_rate_all     numeric,
  player_history_hit_rate_recent5 numeric,
  player_history_hit_rate_recent10 numeric,
  player_data_quality             numeric,
  player_empirical_weight         numeric,
  positional_matchup_reliability  numeric,
  positional_matchup_sample_rows  integer,
  positional_matchup_sample_matches integer,
  role_confidence                 numeric,
  referee_cards_multiplier        numeric,
  lineups_loaded                  boolean,
  is_player_sidelined             boolean,
  lineup_type                     text,
  model_probability_pre_blend     numeric,
  market_prior_applied            boolean,
  market_prior_weight             numeric,
  calibration_applied             boolean,
  calibration_source              text,
  calibration_sample_size         integer,
  calibration_wins                integer,
  calibration_losses              integer,
  calibration_reliability_effective numeric,
  calibration_reliability_raw     numeric,
  calibration_bucket_center       numeric,
  calibration_bucket_distance     numeric,
  calibration_shift_logit         numeric,
  calibration_prob_delta          numeric,
  calibration_guard_passed        boolean,
  decision_odds                   numeric,
  decision_implied_prob           numeric,
  decision_price_provenance       text        not null,
  first_emit_odds                 numeric,
  first_emit_implied_prob         numeric,
  first_emit_bookmaker_id         integer,
  first_emit_odd_id               bigint,
  price_moved_after_first_emit    boolean,
  fair_prob_novig                 numeric,
  edge                            numeric,
  edge_novig                      numeric,
  expected_value                  numeric,
  market_overround                numeric,
  bookmaker_overround             numeric,
  decision_class                  text        not null,
  can_enter_prediction_ai         boolean,
  qualifies_value_bet             boolean,
  action_recommendation           text,
  value_bet_block_reason          text,
  skip_reason                     text,
  sample_guard_passed             boolean,
  sample_guard_reason             text,
  quality_class                   text,
  value_signal                    text,
  market_skill_class              text,
  risk_flags                      jsonb,
  confidence                      numeric,
  bet_score                       numeric,
  is_playable                     boolean,
  market_status                   text,
  suggested_stake                 numeric,
  gate_thresholds                 jsonb,
  materialized_at                 timestamptz not null default now(),
  decision_fingerprint            text        not null,
  constraint prediction_episodes_source_emission_uq unique (source_emission_id),
  constraint prediction_episodes_prediction_key_uq  unique (prediction_key),
  constraint prediction_episodes_policy_window_ck
    check (policy_window in ('AI_STATS_V24', 'AI_2_0_V3')),
  constraint prediction_episodes_decision_class_ck
    check (decision_class in ('accepted', 'rejected', 'skipped', 'unknown')),
  constraint prediction_episodes_price_provenance_ck
    check (decision_price_provenance in ('debug_gate_verified', 'engine_upsert_coherent'))
);

comment on table public.prediction_episodes is
  'WinAI Second Brain Phase 1. Immutable PREMATCH decision memory: one row per candidate decision observed by WinAI, accepted or rejected. Contains NO outcome, NO settlement, NO closing price and NO CLV - those live in v_prediction_episode_outcomes. Append-only: the backfill never updates an existing episode, it records drift via decision_fingerprint.';

comment on column public.prediction_episodes.decision_observed_at is
  'prediction_emissions.emitted_at - timestamp of the LAST engine evaluation, which is the evaluation actually persisted. Written only by the engine upsert path; never by settlement or closing capture. NOT emitted_at_first (that is first_observed_at) and NOT last_updated (contaminated by post-kickoff closing capture on 78.4% of in-window rows).';

comment on column public.prediction_episodes.decision_odds is
  'prediction_emissions.odds_decimal - the price the persisted decision was evaluated against. Verified: meta.debug_gate.odds_decimal = odds_decimal on 74412/74412 in-window instrumented rows. Use this, not first_emit_odds, whenever pairing a price with edge/EV/prob/meta.';

comment on column public.prediction_episodes.first_emit_odds is
  'prediction_emissions.odds_at_emit - FIRST_EMIT_FROZEN. This is the price CLV is defined against (clv_odds_abs = odds_at_emit - odds_closing). It is NOT the price the persisted decision used when price_moved_after_first_emit is true.';

comment on column public.prediction_episodes.decision_fingerprint is
  'md5 over the decision-defining tuple. A backfill re-run that finds a different fingerprint for an existing prediction_key has detected source drift; it reports it and does not mutate the episode.';

comment on column public.prediction_episodes.underlying_event_key is
  'The football quantity whose realisation settles this episode (fixture + market + scope + side + entity), independent of line, direction and bookmaker. Episodes sharing this key are NOT independent observations.';

comment on column public.prediction_episodes.minutes_to_kickoff_derived is
  'Derived from fixture_kickoff_at as observed at materialisation time. A rescheduled fixture makes this retrospectively wrong; kickoff_time_provenance records that. minutes_to_kickoff_stored carries the (mostly NULL) value the engine actually persisted.';

create index if not exists prediction_episodes_fixture_idx
  on public.prediction_episodes (fixture_cluster_id);
create index if not exists prediction_episodes_event_idx
  on public.prediction_episodes (underlying_event_key);
create index if not exists prediction_episodes_window_decision_idx
  on public.prediction_episodes (policy_window, decision_class);
create index if not exists prediction_episodes_market_idx
  on public.prediction_episodes (market_key, decision_observed_at);
create index if not exists prediction_episodes_observed_idx
  on public.prediction_episodes (decision_observed_at);
create index if not exists prediction_episodes_basis_idx
  on public.prediction_episodes (prediction_first_basis)
  where prediction_first_basis is not null;

alter table public.prediction_episodes enable row level security;
revoke all on public.prediction_episodes from public;
revoke all on public.prediction_episodes from anon, authenticated;
revoke all on sequence public.prediction_episodes_episode_id_seq from public;
revoke all on sequence public.prediction_episodes_episode_id_seq from anon, authenticated;;
