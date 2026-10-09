begin;

-- Phase 7.7B1.4A: Compare V2's dedicated function owner is the sole creator
-- for future privileged functions, procedures and sequences. This avoids a
-- global postgres default-ACL change outside Compare V2's governance scope.
set local lock_timeout = '5s';

-- winai_function_owner is deliberately a dedicated non-login creator. Its
-- global defaults are safe to harden because the role is reserved for this
-- controlled object family, unlike postgres.
set local role winai_function_owner;
alter default privileges for role winai_function_owner
  revoke execute on functions from public, anon, authenticated, service_role;
alter default privileges for role winai_function_owner
  revoke all privileges on sequences from public, anon, authenticated, service_role;
reset role;

-- Remove the explicit per-schema postgres grants. PostgreSQL's global PUBLIC
-- default for postgres functions remains intentionally untouched; the creator
-- ownership guard below prevents future Compare V2 functions from using it.
alter default privileges for role postgres in schema compare_v2
  revoke execute on functions from service_role;
alter default privileges for role postgres in schema compare_v2
  revoke all privileges on sequences from service_role;

-- Exact service_role allowlist for the two current SECURITY INVOKER raw
-- writers and the frozen shadow runtime. See the versioned ACL manifest for
-- the full transitive dependency classification.
grant execute on function
  compare_v2.assert_source_allowed(text),
  compare_v2.canonical_fixture_result_score_payload(public.fixtures,jsonb),
  compare_v2.canonical_fixture_schedule_payload(public.fixtures),
  compare_v2.canonical_fixture_statistics_payload(public.fixtures,jsonb,text),
  compare_v2.canonical_jsonb_sha256(jsonb),
  compare_v2.canonical_nullable_numeric(jsonb),
  compare_v2.capture_control_active_epoch(text),
  compare_v2.capture_fixture_result_from_score_snapshot(integer,jsonb),
  compare_v2.capture_fixture_schedule_from_current(integer),
  compare_v2.capture_fixture_statistics_from_sync(integer),
  compare_v2.capture_live_availability_revision(text,text,text,text,timestamptz,text,jsonb,text,timestamptz),
  compare_v2.capture_schedule_result_after_fixture_sync(integer,jsonb),
  compare_v2.fixture_result_capture_active_epoch(),
  compare_v2.fixture_schedule_capture_active_epoch(),
  compare_v2.fixture_statistics_capture_active_epoch()
to service_role;

-- PostgreSQL created the legacy postgres-owned functions with PUBLIC EXECUTE.
-- Revoke that implicit API surface by their exact signatures before retaining
-- the bounded service_role raw-writer closure above.
revoke execute on function
  compare_v2.assert_source_allowed(text),
  compare_v2.canonical_fixture_result_score_payload(public.fixtures,jsonb),
  compare_v2.canonical_fixture_schedule_payload(public.fixtures),
  compare_v2.canonical_fixture_statistics_payload(public.fixtures,jsonb,text),
  compare_v2.canonical_jsonb_sha256(jsonb),
  compare_v2.canonical_nullable_numeric(jsonb),
  compare_v2.capture_control_active_epoch(text),
  compare_v2.capture_fixture_result_from_score_snapshot(integer,jsonb),
  compare_v2.capture_fixture_schedule_from_current(integer),
  compare_v2.capture_fixture_statistics_from_sync(integer),
  compare_v2.capture_live_availability_revision(text,text,text,text,timestamptz,text,jsonb,text,timestamptz),
  compare_v2.capture_schedule_result_after_fixture_sync(integer,jsonb),
  compare_v2.fixture_result_capture_active_epoch(),
  compare_v2.fixture_schedule_capture_active_epoch(),
  compare_v2.fixture_statistics_capture_active_epoch()
from public, anon, authenticated;

-- Explicitly deny postgres-owned non-runtime functions. This is intentionally
-- a signature-level list, not a schema-wide blanket revoke.
revoke execute on function
  compare_v2.activate_fixture_result_capture(jsonb),
  compare_v2.activate_fixture_schedule_capture(jsonb),
  compare_v2.activate_fixture_statistics_capture(jsonb),
  compare_v2.attach_forecast_emission_feature_lineage(uuid,text,text),
  compare_v2.availability_ledger_validate(),
  compare_v2.availability_revision_as_of(text,text,timestamptz),
  compare_v2.availability_revision_is_certified(bigint,timestamptz),
  compare_v2.begin_forecast_inference_attempt(integer,text,text,text),
  compare_v2.bind_forecast_inference_attempt_source_set(uuid,text,text),
  compare_v2.build_goal_1x2_feature_snapshot(integer,timestamptz,text,text,timestamptz),
  compare_v2.build_goal_1x2_sports_time_snapshot(integer),
  compare_v2.canonical_fixture_result_payload(public.fixtures,text),
  compare_v2.capture_compare_v2_fixture_bundle(jsonb,jsonb,text,timestamptz,text,timestamptz,boolean),
  compare_v2.capture_fixture_schedule_after_raw_write(),
  compare_v2.complete_forecast_inference_attempt(uuid,jsonb,jsonb),
  compare_v2.create_forecast_emission(integer,text,text,text,text,text,text,jsonb,jsonb),
  compare_v2.definition_hash_for(text,text,text),
  compare_v2.definition_is_approved(text,text,text,timestamptz),
  compare_v2.disable_fixture_result_capture(jsonb),
  compare_v2.disable_fixture_schedule_capture(jsonb),
  compare_v2.disable_fixture_statistics_capture(jsonb),
  compare_v2.evaluate_availability_gate(text,timestamptz),
  compare_v2.reconcile_goal_ft_90_result(bigint),
  compare_v2.register_availability_source_set(bigint[]),
  compare_v2.reject_mutation(),
  compare_v2.resolve_goal_ft_90_label(text,integer,integer,text,text,text),
  compare_v2.upsert_availability_fixture(jsonb),
  compare_v2.validate_availability_revision_event(),
  compare_v2.validate_definition_hash(),
  compare_v2.validate_definition_lifecycle_event(),
  compare_v2.validate_forecast_emission(),
  compare_v2.validate_forecast_emission_event()
from public, anon, authenticated, service_role;

-- These legacy trigger functions also inherited public execution. They are not
-- RPC surfaces and trigger invocation remains unchanged.
revoke execute on function
  compare_v2.validate_forecast_emission(),
  compare_v2.validate_forecast_emission_event()
from public, anon, authenticated;

-- Shadow functions are owned by the dedicated creator; preserve exactly the
-- certified runner RPCs and deny its governance/internal helpers as owner.
set local role winai_function_owner;
revoke execute on function
  compare_v2.shadow_current_control_state(),
  compare_v2.shadow_readiness_gate(jsonb),
  compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb),
  compare_v2.record_shadow_attempt_outcome(uuid,text,jsonb,jsonb),
  compare_v2.persist_shadow_canary_emission(uuid,jsonb,jsonb,jsonb,text,jsonb)
from public, anon, authenticated;
grant execute on function
  compare_v2.shadow_current_control_state(),
  compare_v2.shadow_readiness_gate(jsonb),
  compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb),
  compare_v2.record_shadow_attempt_outcome(uuid,text,jsonb,jsonb),
  compare_v2.persist_shadow_canary_emission(uuid,jsonb,jsonb,jsonb,text,jsonb)
to service_role;
revoke execute on function
  compare_v2.shadow_assert_execution_gate(jsonb),
  compare_v2.shadow_insert_attempt_outcome(uuid,text,jsonb,jsonb,boolean),
  compare_v2.shadow_record_control_event(text,jsonb,jsonb),
  compare_v2.shadow_record_readiness_governance_event(text,text,jsonb),
  compare_v2.shadow_subject_approved(text),
  compare_v2.shadow_valid_artifact(jsonb),
  compare_v2.shadow_valid_canary_config(jsonb)
from public, anon, authenticated, service_role;
reset role;

-- Existing sequences are identity-backed implementation details. Direct
-- service_role access is not part of any approved runtime contract.
revoke all privileges on sequence
  compare_v2.availability_ledger_id_seq,
  compare_v2.availability_revision_events_id_seq,
  compare_v2.definition_lifecycle_events_id_seq,
  compare_v2.fixture_result_capture_control_events_id_seq,
  compare_v2.fixture_schedule_capture_control_events_id_seq,
  compare_v2.fixture_statistics_capture_control_events_id_seq,
  compare_v2.forecast_emission_events_id_seq
from service_role;
set local role winai_function_owner;
revoke all privileges on sequence
  compare_v2.shadow_attempt_outcomes_id_seq,
  compare_v2.shadow_control_events_id_seq,
  compare_v2.shadow_readiness_governance_events_id_seq
from service_role;
reset role;

commit;
