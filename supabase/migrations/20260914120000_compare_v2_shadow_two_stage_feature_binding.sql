begin;

-- Phase 7.8D.1E: split DB-owned attempt/source freeze from feature binding.
-- The existing six-argument begin RPC remains versioned for historical callers;
-- the runtime receives this overload and the append-only bind RPC instead.
set local lock_timeout = '5s';

set local role winai_function_owner;

create or replace function compare_v2.begin_shadow_canary_attempt(
  p_fixture_id integer,
  p_source_ledger_ids bigint[],
  p_artifact jsonb,
  p_explicit_retry_token text default null,
  p_provenance jsonb default '{}'::jsonb
)
returns table(attempt_id uuid, availability_status text, reason_codes jsonb, duplicate_suppressed boolean)
language plpgsql security definer
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_cutoff timestamptz := clock_timestamp();
  v_control_id bigint;
  v_schedule compare_v2.availability_ledger%rowtype;
  v_source_hash text;
  v_gate jsonb;
  v_status text;
  v_reasons jsonb := '[]'::jsonb;
  v_candidate text;
  v_existing compare_v2.forecast_inference_attempts%rowtype;
  v_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_config jsonb;
  v_count integer;
  v_max integer;
begin
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'runner_invocation_ref') then
    raise exception using errcode='22023', message='compare_v2: shadow attempt provenance is incomplete';
  end if;

  v_control_id := compare_v2.shadow_assert_execution_gate(p_artifact);
  select * into v_schedule
  from compare_v2.availability_revision_as_of('fixture_schedule','fixture:'||p_fixture_id,v_cutoff);

  if v_schedule.id is null then
    v_status := 'AVAILABILITY_INCOMPLETE';
    v_reasons := jsonb_build_array('TARGET_SCHEDULE_NOT_CERTIFIED_AS_OF_CUTOFF');
  elsif v_schedule.event_time <= v_cutoff then
    v_status := 'AVAILABILITY_VIOLATION';
    v_reasons := jsonb_build_array('TARGET_KICKOFF_NOT_FUTURE_AT_CUTOFF');
  elsif p_source_ledger_ids is null or cardinality(p_source_ledger_ids)=0 then
    v_status := 'AVAILABILITY_INCOMPLETE';
    v_reasons := jsonb_build_array('SOURCE_SET_NOT_PROVIDED');
  else
    v_source_hash := compare_v2.register_availability_source_set(p_source_ledger_ids);
    if not exists (
      select 1 from compare_v2.availability_source_set_members m
      where m.source_revision_set_hash=v_source_hash and m.ledger_id=v_schedule.id
    ) then
      v_status := 'AVAILABILITY_INCOMPLETE';
      v_reasons := jsonb_build_array('TARGET_SCHEDULE_MISSING_FROM_SOURCE_SET');
    elsif exists (
      select 1
      from compare_v2.availability_source_set_members m
      join compare_v2.availability_ledger l on l.id=m.ledger_id
      where m.source_revision_set_hash=v_source_hash
        and l.id<>v_schedule.id
        and l.event_time>=v_schedule.event_time
    ) then
      v_status := 'AVAILABILITY_VIOLATION';
      v_reasons := jsonb_build_array('SPORTS_TIME_SOURCE_NOT_BEFORE_TARGET_KICKOFF');
    else
      v_gate := compare_v2.evaluate_availability_gate(v_source_hash,v_cutoff);
      v_status := v_gate->>'status';
      if v_status='AVAILABILITY_CERTIFIED' and (
        not exists (select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.source_type='fixture_result')
        or not exists (select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.source_type='fixture_statistics_ft')
      ) then
        v_status := 'AVAILABILITY_INCOMPLETE';
        v_reasons := jsonb_build_array('REQUIRED_HISTORICAL_SOURCE_TYPE_MISSING');
      elsif v_status <> 'AVAILABILITY_CERTIFIED' then
        v_reasons := jsonb_build_array('SOURCE_SET_'||v_status);
      end if;
    end if;
  end if;

  v_candidate := compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'fixture_id',p_fixture_id,
    'schedule_ledger_id',v_schedule.id,
    'source_set_hash',v_source_hash,
    'artifact',p_artifact,
    'explicit_retry_token',p_explicit_retry_token
  ));
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_candidate:'||v_candidate,0));
  select * into v_existing from compare_v2.forecast_inference_attempts where shadow_candidate_key=v_candidate;
  if found then
    return query select v_existing.attempt_id,v_existing.availability_status,v_existing.reason_codes,true;
    return;
  end if;

  v_config := compare_v2.shadow_current_control_state()->'canary_config';
  v_max := (v_config->>'max_attempts_per_run')::integer;
  select count(*) into v_count
  from compare_v2.forecast_inference_attempts
  where shadow_control_event_id=v_control_id;
  if v_count >= v_max then
    raise exception using errcode='55000', message='compare_v2: canary attempt limit reached';
  end if;

  insert into compare_v2.forecast_inference_attempts(
    fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,
    deployment_manifest_hash,contract_registry_hash,universe_version,
    availability_status,reason_codes,shadow_candidate_key,shadow_control_event_id,
    bridge_provenance_hash,deployment_manifest_internal_hash,selector_registry_hash,
    source_dependency_manifest_hash,requested_source_revision_set_hash,explicit_retry_token
  ) values (
    p_fixture_id,v_cutoff,v_schedule.id,p_artifact->>'deployment_manifest_sha256',
    p_artifact->>'selector_registry_sha256',p_artifact->>'universe_version',
    v_status,v_reasons,v_candidate,v_control_id,p_artifact->>'bridge_sha256',
    p_artifact->>'deployment_manifest_internal_hash',p_artifact->>'selector_registry_sha256',
    p_artifact->>'source_dependency_manifest_sha256',v_source_hash,p_explicit_retry_token
  ) returning * into v_attempt;

  -- Certified attempts stop here.  The source-set row and SCORER_READY are
  -- created only by bind_shadow_feature_snapshot after the runner has built
  -- the exact snapshot from this immutable cutoff/source freeze.
  if v_status <> 'AVAILABILITY_CERTIFIED' then
    perform compare_v2.shadow_insert_attempt_outcome(v_attempt.attempt_id,v_status,v_reasons,p_provenance,true);
  end if;
  return query select v_attempt.attempt_id,v_attempt.availability_status,v_attempt.reason_codes,false;
end;
$$;

create or replace function compare_v2.bind_shadow_feature_snapshot(
  p_attempt_id uuid,
  p_feature_snapshot_id text,
  p_provenance jsonb default '{}'::jsonb
)
returns table(attempt_id uuid, source_revision_set_hash text, feature_snapshot_id text, scorer_ready boolean, already_bound boolean)
language plpgsql security definer
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
  v_artifact jsonb;
  v_control_id bigint;
  v_kickoff timestamptz;
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'runner_invocation_ref') then
    raise exception using errcode='22023', message='compare_v2: feature binding provenance is incomplete';
  end if;
  if coalesce(p_feature_snapshot_id,'') !~ '^[0-9a-f]{64}$' then
    raise exception using errcode='22023', message='compare_v2: feature snapshot id must be a lowercase sha256';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_attempt:'||p_attempt_id::text,0));
  select * into v_attempt from compare_v2.forecast_inference_attempts where attempt_id=p_attempt_id;
  if not found then
    raise exception using errcode='22023', message='compare_v2: shadow attempt not found';
  end if;
  if v_attempt.availability_status <> 'AVAILABILITY_CERTIFIED' then
    raise exception using errcode='22023', message='compare_v2: feature binding requires availability-certified attempt';
  end if;
  if v_attempt.requested_source_revision_set_hash is null then
    raise exception using errcode='22023', message='compare_v2: attempt has no frozen source revision set';
  end if;

  v_artifact := jsonb_build_object(
    'bridge_sha256',v_attempt.bridge_provenance_hash,
    'deployment_manifest_sha256',v_attempt.deployment_manifest_hash,
    'deployment_manifest_internal_hash',v_attempt.deployment_manifest_internal_hash,
    'selector_registry_sha256',v_attempt.selector_registry_hash,
    'source_dependency_manifest_sha256',v_attempt.source_dependency_manifest_hash,
    'universe_version',v_attempt.universe_version
  );
  v_control_id := compare_v2.shadow_assert_execution_gate(v_artifact);
  if v_control_id <> v_attempt.shadow_control_event_id then
    raise exception using errcode='22023', message='compare_v2: shadow control session changed';
  end if;
  select (payload->>'kickoff_at')::timestamptz into v_kickoff
  from compare_v2.availability_ledger where id=v_attempt.frozen_schedule_ledger_id;
  if v_kickoff is null or clock_timestamp() >= v_kickoff then
    raise exception using errcode='22023', message='compare_v2: feature binding is past frozen kickoff';
  end if;

  select * into v_source
  from compare_v2.forecast_inference_attempt_source_sets
  where attempt_id=p_attempt_id;
  if found then
    if v_source.source_revision_set_hash is distinct from v_attempt.requested_source_revision_set_hash
       or v_source.feature_snapshot_id is distinct from p_feature_snapshot_id then
      raise exception using errcode='22023', message='compare_v2: feature snapshot rebind rejected';
    end if;
    return query select p_attempt_id,v_source.source_revision_set_hash,v_source.feature_snapshot_id,true,true;
    return;
  end if;

  insert into compare_v2.forecast_inference_attempt_source_sets(attempt_id,source_revision_set_hash,feature_snapshot_id)
  values(p_attempt_id,v_attempt.requested_source_revision_set_hash,p_feature_snapshot_id);
  perform compare_v2.shadow_insert_attempt_outcome(p_attempt_id,'SCORER_READY','[]'::jsonb,p_provenance,true);
  return query select p_attempt_id,v_attempt.requested_source_revision_set_hash,p_feature_snapshot_id,true,false;
end;
$$;

-- The dedicated runtime uses only the two-stage contract.  The historical
-- six-argument begin remains available to its separately audited callers, but
-- cannot be selected accidentally by the runtime principal.
revoke execute on function compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb)
from compare_v2_shadow_runtime, compare_v2_shadow_runner_login;
revoke all on function compare_v2.begin_shadow_canary_attempt(integer,bigint[],jsonb,text,jsonb), compare_v2.bind_shadow_feature_snapshot(uuid,text,jsonb)
from public, anon, authenticated, service_role, compare_v2_shadow_runner_login;
grant execute on function compare_v2.begin_shadow_canary_attempt(integer,bigint[],jsonb,text,jsonb), compare_v2.bind_shadow_feature_snapshot(uuid,text,jsonb)
to compare_v2_shadow_runtime;

reset role;
commit;
