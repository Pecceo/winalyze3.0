begin;

-- Phase 7.8D.1A: a passwordless, least-privilege PostgreSQL principal for
-- the one-shot Compare V2 shadow runner.  The private compare_v2 schema stays
-- outside PostgREST; this role is for the Shared *Session* Pooler only.
set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- This migration is intentionally a one-time provisioning operation.  A
-- pre-existing principal is a governance collision, never something to adopt
-- silently.  Password provisioning is explicitly a later operator action.
do $$
begin
  if exists (select 1 from pg_roles where rolname in ('compare_v2_shadow_runtime','compare_v2_shadow_runner_login')) then
    raise exception using errcode = '42710', message = 'compare_v2: shadow runtime role already exists';
  end if;
end;
$$;

create role compare_v2_shadow_runtime
  nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls noinherit;
create role compare_v2_shadow_runner_login
  login inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls
  password null connection limit 1;
grant compare_v2_shadow_runtime to compare_v2_shadow_runner_login;

-- A compromised runner session must time out before it can outlive the
-- frozen one-shot CANARY envelope.  SSL is required by the runner DSN contract
-- and is deliberately not emulated through a global pg_hba change here.
alter role compare_v2_shadow_runner_login set statement_timeout = '120s';
alter role compare_v2_shadow_runner_login set lock_timeout = '5s';
alter role compare_v2_shadow_runner_login set idle_in_transaction_session_timeout = '30s';

grant usage on schema compare_v2 to compare_v2_shadow_runtime;

-- Never give the runtime broad table capability.  SECURITY DEFINER read models
-- and governed write RPCs below are its only compare_v2 data paths.
revoke all on table
  compare_v2.availability_ledger,
  compare_v2.availability_source_sets,
  compare_v2.availability_source_set_members,
  compare_v2.shadow_control_events,
  compare_v2.shadow_readiness_governance_events,
  compare_v2.shadow_attempt_outcomes,
  compare_v2.forecast_inference_attempts,
  compare_v2.forecast_inference_attempt_source_sets,
  compare_v2.forecast_emissions,
  compare_v2.forecast_emission_feature_lineage
from compare_v2_shadow_runtime, compare_v2_shadow_runner_login;

-- New read-only security-definer functions are owned by the existing dedicated
-- creator.  They expose only the runner's immutable read model; no generic SQL
-- or mutable public.fixtures access is granted.
set local role winai_function_owner;

create function compare_v2.shadow_runner_read_control_and_readiness(p_artifact jsonb)
returns jsonb
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select jsonb_build_object(
    'control', compare_v2.shadow_current_control_state(),
    'readiness', compare_v2.shadow_readiness_gate(p_artifact)
  )
$$;

create function compare_v2.shadow_runner_discover_canary_candidate()
returns table(
  fixture_id integer,
  schedule_ledger_id bigint,
  kickoff_at timestamptz,
  source_ledger_ids bigint[],
  discovered_at timestamptz
)
language plpgsql volatile security definer
set search_path = compare_v2, pg_temp
as $$
declare
  v_cutoff timestamptz := clock_timestamp();
  v_target compare_v2.availability_ledger%rowtype;
  v_history_ids bigint[];
begin
  -- One deterministic next target.  The caller may not ask for a broader
  -- candidate list, so the one-shot cardinality starts at the read boundary.
  with latest_schedule as (
    select distinct on (l.source_entity_key) l.*
    from compare_v2.availability_ledger l
    where l.source_type = 'fixture_schedule'
      and l.first_available_at <= v_cutoff
      and compare_v2.availability_revision_is_certified(l.id, v_cutoff)
    order by l.source_entity_key, l.first_available_at desc, l.id desc
  )
  select * into v_target
  from latest_schedule l
  where l.event_time > v_cutoff
    and coalesce(l.payload->>'fixture_id','') ~ '^[0-9]+$'
    and coalesce(l.payload->>'league_id','') ~ '^[0-9]+$'
    and (l.payload->>'league_id')::integer not in (27,390,486,609)
    and coalesce(l.payload->>'season_id','') ~ '^[0-9]+$'
    and coalesce(l.payload->>'home_team_id','') ~ '^[0-9]+$'
    and coalesce(l.payload->>'away_team_id','') ~ '^[0-9]+$'
    and l.payload ? 'kickoff_at'
  order by l.event_time, (l.payload->>'fixture_id')::integer, l.id
  limit 1;

  if v_target.id is null then
    return;
  end if;

  -- A history bundle is selected only from certified revisions observed by the
  -- discovery cutoff and strictly before the target kickoff.  The begin RPC
  -- independently freezes/validates the supplied set at its DB-owned cutoff.
  with latest_result as (
    select distinct on (l.source_entity_key) l.*
    from compare_v2.availability_ledger l
    where l.source_type = 'fixture_result'
      and l.first_available_at <= v_cutoff
      and l.event_time < v_target.event_time
      and compare_v2.availability_revision_is_certified(l.id, v_cutoff)
    order by l.source_entity_key, l.first_available_at desc, l.id desc
  ), latest_statistics as (
    select distinct on (l.source_entity_key) l.*
    from compare_v2.availability_ledger l
    where l.source_type = 'fixture_statistics_ft'
      and l.first_available_at <= v_cutoff
      and l.event_time < v_target.event_time
      and compare_v2.availability_revision_is_certified(l.id, v_cutoff)
    order by l.source_entity_key, l.first_available_at desc, l.id desc
  ), paired_history as (
    select r.id as ledger_id
    from latest_result r
    join latest_statistics s using (source_entity_key)
    where r.payload ?& array['ht_home','ht_away','ft_90_home','ft_90_away']
    union all
    select s.id as ledger_id
    from latest_result r
    join latest_statistics s using (source_entity_key)
    where r.payload ?& array['ht_home','ht_away','ft_90_home','ft_90_away']
  )
  select coalesce(array_agg(ledger_id order by ledger_id), '{}'::bigint[])
    into v_history_ids
  from paired_history;

  return query select
    (v_target.payload->>'fixture_id')::integer,
    v_target.id,
    v_target.event_time,
    array[v_target.id] || v_history_ids,
    v_cutoff;
end;
$$;

create function compare_v2.shadow_runner_read_attempt(p_attempt_id uuid)
returns jsonb
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'attempt_id', a.attempt_id,
    'fixture_id', a.fixture_id,
    'availability_cutoff_at', a.availability_cutoff_at,
    'frozen_schedule_ledger_id', a.frozen_schedule_ledger_id,
    'availability_status', a.availability_status,
    'reason_codes', a.reason_codes,
    'shadow_candidate_key', a.shadow_candidate_key,
    'shadow_control_event_id', a.shadow_control_event_id,
    'bridge_provenance_hash', a.bridge_provenance_hash,
    'deployment_manifest_hash', a.deployment_manifest_hash,
    'deployment_manifest_internal_hash', a.deployment_manifest_internal_hash,
    'selector_registry_hash', a.selector_registry_hash,
    'source_dependency_manifest_hash', a.source_dependency_manifest_hash,
    'source_revision_set_hash', s.source_revision_set_hash,
    'feature_snapshot_id', s.feature_snapshot_id
  ))
  from compare_v2.forecast_inference_attempts a
  left join compare_v2.forecast_inference_attempt_source_sets s using (attempt_id)
  where a.attempt_id = p_attempt_id
$$;

create function compare_v2.shadow_runner_read_frozen_source_rows(p_attempt_id uuid)
returns table(
  ledger_id bigint,
  source_type text,
  source_entity_key text,
  source_revision_id text,
  payload_hash text,
  event_time timestamptz,
  event_time_basis text,
  first_available_at timestamptz,
  payload jsonb,
  ingestion_mode text
)
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select l.id, l.source_type, l.source_entity_key, l.source_revision_id,
         l.payload_hash, l.event_time, l.event_time_basis, l.first_available_at,
         l.payload, l.ingestion_mode
  from compare_v2.forecast_inference_attempt_source_sets s
  join compare_v2.availability_source_set_members m
    on m.source_revision_set_hash = s.source_revision_set_hash
  join compare_v2.availability_ledger l on l.id = m.ledger_id
  where s.attempt_id = p_attempt_id
  order by l.source_type, l.source_entity_key, l.first_available_at, l.id
$$;

create function compare_v2.shadow_runner_read_persisted_emission(p_attempt_id uuid)
returns jsonb
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'emission_id', e.emission_id,
    'attempt_id', e.attempt_id,
    'fixture_id', e.fixture_id,
    'availability_cutoff_at', e.availability_cutoff_at,
    'forecast_emitted_at', e.forecast_emitted_at,
    'source_revision_set_hash', e.source_revision_set_hash,
    'provenance_root_hash', e.provenance_root_hash
  ))
  from compare_v2.forecast_emissions e
  where e.attempt_id = p_attempt_id
$$;

revoke all on function
  compare_v2.shadow_runner_read_control_and_readiness(jsonb),
  compare_v2.shadow_runner_discover_canary_candidate(),
  compare_v2.shadow_runner_read_attempt(uuid),
  compare_v2.shadow_runner_read_frozen_source_rows(uuid),
  compare_v2.shadow_runner_read_persisted_emission(uuid)
from public, anon, authenticated, service_role;
grant execute on function
  compare_v2.shadow_runner_read_control_and_readiness(jsonb),
  compare_v2.shadow_runner_discover_canary_candidate(),
  compare_v2.shadow_runner_read_attempt(uuid),
  compare_v2.shadow_runner_read_frozen_source_rows(uuid),
  compare_v2.shadow_runner_read_persisted_emission(uuid)
to compare_v2_shadow_runtime;

-- The capability role can use only the exact governed lifecycle writes and the
-- two already-audited read-only gate projections.  It cannot change control
-- state, readiness governance, captures, ACLs, or model provenance.
revoke all on function
  compare_v2.shadow_current_control_state(),
  compare_v2.shadow_readiness_gate(jsonb),
  compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb),
  compare_v2.record_shadow_attempt_outcome(uuid,text,jsonb,jsonb),
  compare_v2.persist_shadow_canary_emission(uuid,jsonb,jsonb,jsonb,text,jsonb),
  compare_v2.shadow_record_control_event(text,jsonb,jsonb),
  compare_v2.shadow_record_readiness_governance_event(text,text,jsonb),
  compare_v2.shadow_assert_execution_gate(jsonb),
  compare_v2.shadow_insert_attempt_outcome(uuid,text,jsonb,jsonb,boolean),
  compare_v2.shadow_subject_approved(text),
  compare_v2.shadow_valid_artifact(jsonb),
  compare_v2.shadow_valid_canary_config(jsonb)
from compare_v2_shadow_runtime, compare_v2_shadow_runner_login;
grant execute on function
  compare_v2.shadow_current_control_state(),
  compare_v2.shadow_readiness_gate(jsonb),
  compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb),
  compare_v2.record_shadow_attempt_outcome(uuid,text,jsonb,jsonb),
  compare_v2.persist_shadow_canary_emission(uuid,jsonb,jsonb,jsonb,text,jsonb)
to compare_v2_shadow_runtime;
reset role;

-- Defense in depth: capability membership is its only application permission;
-- neither the capability nor its LOGIN principal may create objects anywhere.
revoke create on schema public, compare_v2 from compare_v2_shadow_runtime, compare_v2_shadow_runner_login;

comment on role compare_v2_shadow_runtime is
  'Compare V2 one-shot shadow runtime capability: exact RPC/read-model grants only; NOLOGIN, NOBYPASSRLS.';
comment on role compare_v2_shadow_runner_login is
  'Passwordless Compare V2 shadow runner login. Password provisioning is an external, audited secret-management action.';

commit;
