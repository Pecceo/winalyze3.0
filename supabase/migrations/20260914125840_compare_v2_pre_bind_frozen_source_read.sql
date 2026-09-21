begin;

-- Phase 7.8D.2A.2: the source set is frozen on the append-only attempt
-- before feature binding.  The runtime read model must therefore resolve the
-- attempt's requested hash both before and after a feature snapshot is bound.
set local role winai_function_owner;

create or replace function compare_v2.shadow_runner_read_attempt(p_attempt_id uuid)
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
    'source_revision_set_hash', coalesce(s.source_revision_set_hash, a.requested_source_revision_set_hash),
    'feature_snapshot_id', s.feature_snapshot_id
  ))
  from compare_v2.forecast_inference_attempts a
  left join compare_v2.forecast_inference_attempt_source_sets s using (attempt_id)
  where a.attempt_id = p_attempt_id
$$;

create or replace function compare_v2.shadow_runner_read_frozen_source_rows(p_attempt_id uuid)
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
language plpgsql stable security definer
set search_path = compare_v2, pg_temp
as $$
declare
  v_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_bound_hash text;
begin
  select * into v_attempt
  from compare_v2.forecast_inference_attempts
  where attempt_id = p_attempt_id;
  if not found then
    raise exception using errcode = '22023', message = 'compare_v2: shadow attempt not found';
  end if;
  if v_attempt.availability_status <> 'AVAILABILITY_CERTIFIED' then
    raise exception using errcode = '22023', message = 'compare_v2: frozen source read requires availability-certified attempt';
  end if;
  if coalesce(v_attempt.requested_source_revision_set_hash, '') = '' then
    raise exception using errcode = '22023', message = 'compare_v2: attempt has no frozen source revision set';
  end if;

  select source_revision_set_hash into v_bound_hash
  from compare_v2.forecast_inference_attempt_source_sets
  where attempt_id = p_attempt_id;
  if found and v_bound_hash is distinct from v_attempt.requested_source_revision_set_hash then
    raise exception using errcode = '22023', message = 'compare_v2: bound source set differs from attempt freeze';
  end if;
  if not exists (
    select 1 from compare_v2.availability_source_set_members
    where source_revision_set_hash = v_attempt.requested_source_revision_set_hash
  ) then
    raise exception using errcode = '22023', message = 'compare_v2: frozen source set has no members';
  end if;
  if exists (
    select 1
    from compare_v2.availability_source_set_members m
    join compare_v2.availability_ledger l on l.id = m.ledger_id
    where m.source_revision_set_hash = v_attempt.requested_source_revision_set_hash
      and l.first_available_at > v_attempt.availability_cutoff_at
  ) then
    raise exception using errcode = '22023', message = 'compare_v2: frozen source set violates attempt cutoff';
  end if;

  return query
  select l.id, l.source_type, l.source_entity_key, l.source_revision_id,
         l.payload_hash, l.event_time, l.event_time_basis, l.first_available_at,
         l.payload, l.ingestion_mode
  from compare_v2.availability_source_set_members m
  join compare_v2.availability_ledger l on l.id = m.ledger_id
  where m.source_revision_set_hash = v_attempt.requested_source_revision_set_hash
  order by l.source_type, l.source_entity_key, l.first_available_at, l.id;
end;
$$;

-- PostgreSQL exposes OUT parameter names as PL/pgSQL variables.  Qualify the
-- table-side attempt_id references so the already-frozen bind contract is
-- executable rather than ambiguously resolving its append-only lookup.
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
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'runner_invocation_ref') then
    raise exception using errcode='22023', message='compare_v2: feature binding provenance is incomplete';
  end if;
  if coalesce(p_feature_snapshot_id,'') !~ '^[0-9a-f]{64}$' then
    raise exception using errcode='22023', message='compare_v2: feature snapshot id must be a lowercase sha256';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_attempt:'||p_attempt_id::text,0));
  select a.* into v_attempt from compare_v2.forecast_inference_attempts a where a.attempt_id=p_attempt_id;
  if not found then raise exception using errcode='22023', message='compare_v2: shadow attempt not found'; end if;
  if v_attempt.availability_status <> 'AVAILABILITY_CERTIFIED' then raise exception using errcode='22023', message='compare_v2: feature binding requires availability-certified attempt'; end if;
  if v_attempt.requested_source_revision_set_hash is null then raise exception using errcode='22023', message='compare_v2: attempt has no frozen source revision set'; end if;
  v_artifact := jsonb_build_object('bridge_sha256',v_attempt.bridge_provenance_hash,'deployment_manifest_sha256',v_attempt.deployment_manifest_hash,'deployment_manifest_internal_hash',v_attempt.deployment_manifest_internal_hash,'selector_registry_sha256',v_attempt.selector_registry_hash,'source_dependency_manifest_sha256',v_attempt.source_dependency_manifest_hash,'universe_version',v_attempt.universe_version);
  v_control_id := compare_v2.shadow_assert_execution_gate(v_artifact);
  if v_control_id <> v_attempt.shadow_control_event_id then raise exception using errcode='22023', message='compare_v2: shadow control session changed'; end if;
  select (l.payload->>'kickoff_at')::timestamptz into v_kickoff from compare_v2.availability_ledger l where l.id=v_attempt.frozen_schedule_ledger_id;
  if v_kickoff is null or clock_timestamp() >= v_kickoff then raise exception using errcode='22023', message='compare_v2: feature binding is past frozen kickoff'; end if;
  select s.* into v_source from compare_v2.forecast_inference_attempt_source_sets s where s.attempt_id=p_attempt_id;
  if found then
    if v_source.source_revision_set_hash is distinct from v_attempt.requested_source_revision_set_hash or v_source.feature_snapshot_id is distinct from p_feature_snapshot_id then raise exception using errcode='22023', message='compare_v2: feature snapshot rebind rejected'; end if;
    return query select p_attempt_id,v_source.source_revision_set_hash,v_source.feature_snapshot_id,true,true;
    return;
  end if;
  insert into compare_v2.forecast_inference_attempt_source_sets(attempt_id,source_revision_set_hash,feature_snapshot_id) values(p_attempt_id,v_attempt.requested_source_revision_set_hash,p_feature_snapshot_id);
  perform compare_v2.shadow_insert_attempt_outcome(p_attempt_id,'SCORER_READY','[]'::jsonb,p_provenance,true);
  return query select p_attempt_id,v_attempt.requested_source_revision_set_hash,p_feature_snapshot_id,true,false;
end;
$$;

revoke all on function
  compare_v2.shadow_runner_read_attempt(uuid),
  compare_v2.shadow_runner_read_frozen_source_rows(uuid)
from public, anon, authenticated, service_role, compare_v2_shadow_runner_login;
grant execute on function
  compare_v2.shadow_runner_read_attempt(uuid),
  compare_v2.shadow_runner_read_frozen_source_rows(uuid)
to compare_v2_shadow_runtime;

reset role;
commit;
