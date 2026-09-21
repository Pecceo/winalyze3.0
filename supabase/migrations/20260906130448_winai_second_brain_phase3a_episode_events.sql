create table if not exists public.prediction_episode_model_snapshots (
  model_sha       text        primary key,
  snapshot        jsonb       not null,
  byte_size       integer     not null,
  first_seen_at   timestamptz not null default now()
);

comment on table public.prediction_episode_model_snapshots is
  'WinAI Second Brain Phase 3A. Content-addressed store of meta.model_snapshot (lambda, debug_inputs, period lambdas). Referenced by prediction_episode_events.model_sha. Deduplicated: one row per distinct football context, not per evaluation.';

create table if not exists public.prediction_episode_events (
  event_id                  bigserial primary key,
  prediction_key            text        not null,
  source_emission_id        bigint      not null,
  fixture_id                integer,
  league_id                 integer,
  market_id                 integer,
  market_key                text,
  market_family             text,
  correlation_family        text,
  bookmaker_id              integer,
  odd_id                    bigint,
  selection_key             text,
  selection_label           text,
  scope                     text,
  side                      text,
  direction                 text,
  line                      numeric,
  line_key                  text,
  total                     numeric,
  handicap                  numeric,
  entity_id                 bigint,
  team_id                   bigint,
  card_id                   text,
  raw_model_version         text,
  decision_version          text,
  gate_version              text,
  evaluated_at              timestamptz not null,
  time_provenance           text        not null default 'db_capture_clock_timestamp',
  engine_emitted_at         timestamptz,
  engine_emitted_at_first   timestamptz,
  fixture_kickoff_at        timestamptz,
  kickoff_provenance        text,
  minutes_to_kickoff        integer,
  decision_is_prematch      boolean,
  model_probability_pre_blend numeric,
  prob_raw                  numeric,
  prob_cal                  numeric,
  prob_final                numeric,
  probability_source        text,
  expected                  numeric,
  used_lambda               numeric,
  lambda_home               numeric,
  lambda_away               numeric,
  lambda_total              numeric,
  model_sha                 text references public.prediction_episode_model_snapshots(model_sha),
  calibration_run_id_used   bigint,
  calibration_applied       boolean,
  calibration_source        text,
  calibration_reason        text,
  calibration_factor        numeric,
  calibration_sample_size   integer,
  calibration_reliability_effective numeric,
  calibration_bucket_distance numeric,
  calibration_prob_delta    numeric,
  calibration_guard_passed  boolean,
  decision_odds             numeric,
  decision_implied_prob     numeric,
  fair_prob_novig           numeric,
  market_overround          numeric,
  edge                      numeric,
  edge_novig                numeric,
  expected_value            numeric,
  decision_class            text,
  quality_class             text,
  market_skill_class        text,
  value_bet_block_reason    text,
  skip_reason               text,
  confidence                numeric,
  bet_score                 numeric,
  is_playable               boolean,
  market_status             text,
  gate_thresholds           jsonb,
  risk_flags                jsonb,
  meta_rest                 jsonb,
  decision_fingerprint      text        not null,
  prev_decision_fingerprint text,
  capture_reason            text        not null,
  source_txid               bigint,
  tg_op                     text        not null,
  constraint prediction_episode_events_capture_reason_ck
    check (capture_reason in ('insert', 'decision_changed', 'baseline_no_prior_event')),
  constraint prediction_episode_events_tg_op_ck
    check (tg_op in ('INSERT', 'UPDATE'))
);

comment on table public.prediction_episode_events is
  'WinAI Second Brain Phase 3A. APPEND-ONLY continuous decision memory: one row per WinAI evaluation of one prediction_key whose decision-relevant state differed from the immediately preceding persisted state. Covers every supported league and market and both engines (AI Stats V24 and AI 2.0). Contains NO settlement, outcome, closing price or CLV - writes that touch only those columns leave the fingerprint unchanged and append nothing. Never updated and never deleted by the capture path.';

comment on column public.prediction_episode_events.evaluated_at is
  'clock_timestamp() at capture - when this evaluation was actually persisted. NOT emitted_at: AI Stats V24 never advances emitted_at across rescans (Phase 2, 74,411/74,411), so the engine value is carried separately in engine_emitted_at for comparison, never as the event time.';

comment on column public.prediction_episode_events.decision_fingerprint is
  'md5 over to_jsonb(NEW) minus id, minus the write-time clocks (last_updated, emitted_at, emitted_at_first, minutes_to_kickoff_at_emit) and minus every settlement/closing/CLV column. An event exists precisely because this value differed from prev_decision_fingerprint.';

comment on column public.prediction_episode_events.meta_rest is
  'emissions.meta with model_snapshot removed (that lives content-addressed in prediction_episode_model_snapshots under model_sha). meta_rest || snapshot reconstructs the original meta exactly.';

create index if not exists prediction_episode_events_key_time_idx
  on public.prediction_episode_events (prediction_key, evaluated_at);
create index if not exists prediction_episode_events_time_idx
  on public.prediction_episode_events (evaluated_at);
create index if not exists prediction_episode_events_fixture_idx
  on public.prediction_episode_events (fixture_id);
create index if not exists prediction_episode_events_league_market_idx
  on public.prediction_episode_events (league_id, market_key, evaluated_at);
create index if not exists prediction_episode_events_emission_idx
  on public.prediction_episode_events (source_emission_id);

create table if not exists public.prediction_episode_capture_health (
  id              bigserial primary key,
  occurred_at     timestamptz not null default now(),
  prediction_key  text,
  source_emission_id bigint,
  tg_op           text,
  sqlstate        text,
  message         text
);

comment on table public.prediction_episode_capture_health is
  'WinAI Second Brain Phase 3A. One row per capture failure. A non-empty recent window means continuous memory has a hole; it never means the AI runtime is impaired, because capture failures are swallowed by design.';

create index if not exists prediction_episode_capture_health_time_idx
  on public.prediction_episode_capture_health (occurred_at desc);

do $$
declare t text;
begin
  foreach t in array array['prediction_episode_events',
                           'prediction_episode_model_snapshots',
                           'prediction_episode_capture_health']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert on public.%I to service_role', t);
  end loop;
end $$;

revoke all on sequence public.prediction_episode_events_event_id_seq from public;
revoke all on sequence public.prediction_episode_events_event_id_seq from anon, authenticated;
revoke all on sequence public.prediction_episode_capture_health_id_seq from public;
revoke all on sequence public.prediction_episode_capture_health_id_seq from anon, authenticated;
grant usage on sequence public.prediction_episode_events_event_id_seq to service_role;
grant usage on sequence public.prediction_episode_capture_health_id_seq to service_role;;
