begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- A claim keeps the release that created the prospective work item.  Each
-- attempt already records its execution release immutably through batch_id.
-- This ledger authorizes one exact cross-release attempt without widening the
-- ordinary producer_claim_next path.
create table compare_v2.producer_cross_release_retry_authorizations (
  authorization_id uuid primary key default extensions.gen_random_uuid(),
  producer_claim_id uuid not null references compare_v2.producer_claims(producer_claim_id) on delete restrict,
  origin_producer_release_id text not null references compare_v2.producer_releases(producer_release_id) on delete restrict,
  target_producer_release_id text not null references compare_v2.producer_releases(producer_release_id) on delete restrict,
  state text not null check (state in ('AUTHORIZED','CONSUMED')),
  authorized_at timestamptz not null default clock_timestamp(),
  consumed_at timestamptz,
  consumed_batch_id uuid references compare_v2.producer_batches(batch_id) on delete restrict,
  consumed_claim_attempt_id uuid unique references compare_v2.producer_claim_attempts(claim_attempt_id) on delete restrict,
  check (origin_producer_release_id <> target_producer_release_id),
  check (
    (state='AUTHORIZED' and consumed_at is null and consumed_batch_id is null and consumed_claim_attempt_id is null)
    or
    (state='CONSUMED' and consumed_at is not null and consumed_batch_id is not null and consumed_claim_attempt_id is not null)
  )
);

-- One authorization record for the lifetime of one claim.  Consuming it does
-- not make the claim eligible for another cross-release attempt.
alter table compare_v2.producer_cross_release_retry_authorizations
  add constraint producer_cross_release_retry_one_per_claim
  unique(producer_claim_id);

alter table compare_v2.producer_cross_release_retry_authorizations enable row level security;

create policy compare_v2_producer_owner_cross_release_retry_authorizations
on compare_v2.producer_cross_release_retry_authorizations
for all to winai_function_owner using (true) with check (true);

create function compare_v2.producer_cross_release_retry_authorization_update_guard()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.authorization_id<>old.authorization_id
    or new.producer_claim_id<>old.producer_claim_id
    or new.origin_producer_release_id<>old.origin_producer_release_id
    or new.target_producer_release_id<>old.target_producer_release_id
    or new.authorized_at<>old.authorized_at
    or old.state<>'AUTHORIZED'
    or new.state<>'CONSUMED'
    or new.consumed_at is null
    or new.consumed_batch_id is null
    or new.consumed_claim_attempt_id is null then
    raise exception using errcode='55000',message='compare_v2: invalid cross-release retry authorization mutation';
  end if;
  return new;
end $$;

create trigger trg_producer_cross_release_retry_authorization_update_guard
before update on compare_v2.producer_cross_release_retry_authorizations
for each row execute function compare_v2.producer_cross_release_retry_authorization_update_guard();

create trigger trg_producer_cross_release_retry_authorization_immutable_delete
before delete on compare_v2.producer_cross_release_retry_authorizations
for each row execute function compare_v2.reject_mutation();

grant select,insert,update on compare_v2.producer_cross_release_retry_authorizations
to winai_function_owner;

-- Control-plane only.  The compatibility pair is intentionally versioned in
-- SQL so a future release cannot become a retry target merely by existing.
create function compare_v2.authorize_producer_cross_release_retry(
  p_producer_claim_id uuid,
  p_expected_origin_release_id text,
  p_target_release_id text
) returns uuid
language plpgsql volatile security invoker set search_path='' as $$
declare
  v_claim compare_v2.producer_claims%rowtype;
  v_current_attempt compare_v2.producer_claim_attempts%rowtype;
  v_current_batch compare_v2.producer_batches%rowtype;
  v_origin compare_v2.producer_releases%rowtype;
  v_target compare_v2.producer_releases%rowtype;
  v_authorization_id uuid;
begin
  if p_producer_claim_id is null
    or p_expected_origin_release_id is distinct from 'compare_v2_producer_1_1_0'
    or p_target_release_id is distinct from 'compare_v2_producer_1_1_1' then
    raise exception using errcode='22023',message='compare_v2: cross-release retry pair is not certified';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_claim:'||p_producer_claim_id::text,0));
  select * into v_claim from compare_v2.producer_claims
  where producer_claim_id=p_producer_claim_id for update;
  if not found
    or v_claim.producer_release_id<>p_expected_origin_release_id
    or v_claim.state<>'RETRYABLE_FAILED'
    or v_claim.emission_id is not null
    or v_claim.completed_at is not null
    or v_claim.lease_expires_at is not null
    or v_claim.total_attempts<=0
    or v_claim.total_attempts>=3 then
    raise exception using errcode='55000',message='compare_v2: claim is not eligible for cross-release retry authorization';
  end if;

  select * into strict v_current_attempt from compare_v2.producer_claim_attempts
  where claim_attempt_id=v_claim.current_claim_attempt_id and producer_claim_id=v_claim.producer_claim_id;
  select * into strict v_current_batch from compare_v2.producer_batches
  where batch_id=v_current_attempt.batch_id;
  if v_current_attempt.state<>'RETRYABLE_FAILED'
    or v_current_attempt.failure_classification not in ('TRANSIENT_DATABASE','TRANSIENT_TIMEOUT','TRANSIENT_WORKER_LOST')
    or v_current_attempt.finished_at is null
    or v_current_batch.producer_release_id<>v_claim.producer_release_id
    or v_current_batch.state='OPEN'
    or exists(
      select 1 from compare_v2.producer_claim_attempts active_attempt
      where active_attempt.producer_claim_id=v_claim.producer_claim_id
        and active_attempt.state in ('RUNNING','SCORER_SUCCEEDED')
    ) then
    raise exception using errcode='55000',message='compare_v2: claim has an active or non-retryable attempt';
  end if;

  select * into strict v_origin from compare_v2.producer_releases
  where producer_release_id=p_expected_origin_release_id;
  select * into strict v_target from compare_v2.producer_releases
  where producer_release_id=p_target_release_id;
  if v_target.package_manifest_sha256<>'69ac9bae99c7381c3f5b36e9de561d80f146c41d391fed61d76d152d7d8180a3'
    or v_origin.app_release_key<>v_target.app_release_key
    or v_origin.deployment_manifest_hash<>v_target.deployment_manifest_hash
    or v_origin.deployment_manifest_internal_hash<>v_target.deployment_manifest_internal_hash
    or v_origin.selector_registry_hash<>v_target.selector_registry_hash
    or v_origin.source_dependency_manifest_hash<>v_target.source_dependency_manifest_hash
    or v_origin.bridge_provenance_hash<>v_target.bridge_provenance_hash
    or v_origin.universe_version<>v_target.universe_version
    or v_origin.lookahead<>v_target.lookahead
    or v_origin.max_attempts_per_cycle<>v_target.max_attempts_per_cycle
    or v_origin.max_claims_per_batch<>v_target.max_claims_per_batch then
    raise exception using errcode='55000',message='compare_v2: cross-release retry compatibility check failed';
  end if;

  select authorization_id into v_authorization_id
  from compare_v2.producer_cross_release_retry_authorizations
  where producer_claim_id=v_claim.producer_claim_id
  for update;
  if found then
    if exists(
      select 1 from compare_v2.producer_cross_release_retry_authorizations
      where authorization_id=v_authorization_id and state='AUTHORIZED'
        and origin_producer_release_id=p_expected_origin_release_id
        and target_producer_release_id=p_target_release_id
    ) then
      return v_authorization_id;
    end if;
    raise exception using errcode='55000',message='compare_v2: cross-release retry authorization already consumed';
  end if;

  insert into compare_v2.producer_cross_release_retry_authorizations(
    producer_claim_id,origin_producer_release_id,target_producer_release_id,state
  ) values (
    v_claim.producer_claim_id,p_expected_origin_release_id,p_target_release_id,'AUTHORIZED'
  ) returning authorization_id into v_authorization_id;
  return v_authorization_id;
end $$;

set local role winai_function_owner;

-- Runtime path for one exact authorized claim.  Normal producer_claim_next is
-- deliberately untouched and therefore cannot sweep historical releases.
create function compare_v2.producer_claim_authorized_cross_release_retry(
  p_batch_id uuid,
  p_producer_claim_id uuid
) returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare
  v_now timestamptz:=clock_timestamp();
  v_batch compare_v2.producer_batches%rowtype;
  v_target_release compare_v2.producer_releases%rowtype;
  v_claim compare_v2.producer_claims%rowtype;
  v_previous_attempt compare_v2.producer_claim_attempts%rowtype;
  v_previous_batch compare_v2.producer_batches%rowtype;
  v_authorization compare_v2.producer_cross_release_retry_authorizations%rowtype;
  v_forecast_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_claim_attempt compare_v2.producer_claim_attempts%rowtype;
  v_kickoff timestamptz;
begin
  if p_batch_id is null or p_producer_claim_id is null then
    raise exception using errcode='22023',message='compare_v2: exact recovery batch and claim are required';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_claim_global',0));
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_claim:'||p_producer_claim_id::text,0));

  select * into v_batch from compare_v2.producer_batches where batch_id=p_batch_id for update;
  if not found or v_batch.state<>'OPEN' or v_batch.lease_expires_at<=v_now
    or v_batch.processed_count>=v_batch.max_claims
    or v_batch.producer_release_id<>'compare_v2_producer_1_1_1' then
    raise exception using errcode='55000',message='compare_v2: recovery batch is not active or certified';
  end if;
  select * into strict v_target_release from compare_v2.producer_releases
  where producer_release_id=v_batch.producer_release_id;
  if v_target_release.package_manifest_sha256<>'69ac9bae99c7381c3f5b36e9de561d80f146c41d391fed61d76d152d7d8180a3' then
    raise exception using errcode='55000',message='compare_v2: recovery execution release mismatch';
  end if;

  select * into v_claim from compare_v2.producer_claims
  where producer_claim_id=p_producer_claim_id for update;
  if not found
    or v_claim.producer_release_id<>'compare_v2_producer_1_1_0'
    or v_claim.state<>'RETRYABLE_FAILED'
    or v_claim.emission_id is not null
    or v_claim.completed_at is not null
    or v_claim.lease_expires_at is not null
    or v_claim.total_attempts<=0
    or v_claim.total_attempts>=v_target_release.max_attempts_per_cycle then
    raise exception using errcode='55000',message='compare_v2: exact claim is not eligible for authorized recovery';
  end if;
  select * into strict v_previous_attempt from compare_v2.producer_claim_attempts
  where claim_attempt_id=v_claim.current_claim_attempt_id and producer_claim_id=v_claim.producer_claim_id;
  select * into strict v_previous_batch from compare_v2.producer_batches
  where batch_id=v_previous_attempt.batch_id;
  if v_previous_attempt.state<>'RETRYABLE_FAILED'
    or v_previous_attempt.failure_classification not in ('TRANSIENT_DATABASE','TRANSIENT_TIMEOUT','TRANSIENT_WORKER_LOST')
    or v_previous_attempt.finished_at is null
    or v_previous_batch.producer_release_id<>v_claim.producer_release_id
    or v_previous_batch.state='OPEN'
    or exists(
      select 1 from compare_v2.producer_claim_attempts active_attempt
      where active_attempt.producer_claim_id=v_claim.producer_claim_id
        and active_attempt.state in ('RUNNING','SCORER_SUCCEEDED')
    ) then
    raise exception using errcode='55000',message='compare_v2: exact claim has an active or non-retryable attempt';
  end if;

  select * into v_authorization
  from compare_v2.producer_cross_release_retry_authorizations
  where producer_claim_id=v_claim.producer_claim_id
    and origin_producer_release_id=v_claim.producer_release_id
    and target_producer_release_id=v_batch.producer_release_id
    and state='AUTHORIZED'
  for update;
  if not found then
    raise exception using errcode='42501',message='compare_v2: exact cross-release retry is not authorized';
  end if;

  select event_time into v_kickoff from compare_v2.availability_ledger
  where id=v_claim.schedule_ledger_id;
  if v_kickoff is null or v_now>=v_kickoff then
    raise exception using errcode='55000',message='compare_v2: recovery claim is no longer prospective';
  end if;

  insert into compare_v2.forecast_inference_attempts(
    fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,deployment_manifest_hash,
    contract_registry_hash,universe_version,availability_status,reason_codes,
    bridge_provenance_hash,deployment_manifest_internal_hash,selector_registry_hash,
    source_dependency_manifest_hash,requested_source_revision_set_hash
  ) values (
    v_claim.fixture_id,v_batch.cutoff_at,v_claim.schedule_ledger_id,v_target_release.deployment_manifest_hash,
    v_target_release.selector_registry_hash,v_target_release.universe_version,'AVAILABILITY_CERTIFIED','[]'::jsonb,
    v_target_release.bridge_provenance_hash,v_target_release.deployment_manifest_internal_hash,
    v_target_release.selector_registry_hash,v_target_release.source_dependency_manifest_hash,
    v_claim.source_revision_set_hash
  ) returning * into v_forecast_attempt;

  insert into compare_v2.producer_claim_attempts(
    producer_claim_id,batch_id,attempt_number,forecast_attempt_id,state
  ) values (
    v_claim.producer_claim_id,v_batch.batch_id,v_claim.total_attempts+1,v_forecast_attempt.attempt_id,'RUNNING'
  ) returning * into v_claim_attempt;

  update compare_v2.producer_claims set
    state='RUNNING',total_attempts=total_attempts+1,
    current_claim_attempt_id=v_claim_attempt.claim_attempt_id,
    lease_expires_at=v_now+interval '5 minutes'
  where producer_claim_id=v_claim.producer_claim_id;
  update compare_v2.producer_batches set processed_count=processed_count+1
  where batch_id=v_batch.batch_id;
  update compare_v2.producer_cross_release_retry_authorizations set
    state='CONSUMED',consumed_at=v_now,consumed_batch_id=v_batch.batch_id,
    consumed_claim_attempt_id=v_claim_attempt.claim_attempt_id
  where authorization_id=v_authorization.authorization_id;

  return jsonb_build_object(
    'authorization_id',v_authorization.authorization_id,
    'producer_claim_id',v_claim.producer_claim_id,
    'claim_origin_release_id',v_claim.producer_release_id,
    'execution_release_id',v_batch.producer_release_id,
    'claim_attempt_id',v_claim_attempt.claim_attempt_id,
    'forecast_attempt_id',v_forecast_attempt.attempt_id,
    'attempt_number',v_claim_attempt.attempt_number,
    'fixture_id',v_claim.fixture_id,'schedule_ledger_id',v_claim.schedule_ledger_id,
    'source_ledger_ids',to_jsonb(v_claim.source_ledger_ids),
    'generation_cycle_key',v_claim.generation_cycle_key
  );
end $$;

-- Emission provenance follows the release that executed the immutable claim
-- attempt (attempt -> batch -> release).  For ordinary attempts this is the
-- same release as the claim, so their behavior is unchanged.  The one
-- authorized recovery attempt keeps the claim origin at 1.1.0 while recording
-- the emission with the 1.1.1 execution artifact identity.
create or replace function compare_v2.producer_persist_emission_v2(
  p_claim_attempt_id uuid,p_selector_outputs jsonb,p_selector_status_summary jsonb,
  p_availability_notes jsonb,p_provenance_root_hash text
) returns uuid
language plpgsql volatile security definer set search_path='' as $$
declare v_pa compare_v2.producer_claim_attempts%rowtype; v_claim compare_v2.producer_claims%rowtype;
  v_batch compare_v2.producer_batches%rowtype; v_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
  v_release compare_v2.producer_releases%rowtype; v_emission uuid; v_kickoff timestamptz;
  v_ready integer; v_unique integer; v_wave1_ready integer; v_wave1_unique integer; v_markets jsonb;
begin
  if jsonb_typeof(p_selector_outputs)<>'object' or jsonb_typeof(p_selector_outputs->'selectors')<>'array'
    or jsonb_array_length(p_selector_outputs->'selectors')<>59
    or p_selector_outputs->>'wave1_registry_version' is distinct from 'compare_v2_wave1_selector_v1'
    or jsonb_typeof(p_selector_outputs->'wave1_selectors') is distinct from 'array'
    or jsonb_array_length(p_selector_outputs->'wave1_selectors')<>8
    or jsonb_typeof(p_selector_status_summary)<>'object' or jsonb_typeof(p_availability_notes)<>'array'
    or coalesce(p_provenance_root_hash,'')!~'^[0-9a-f]{64}$' then
    raise exception using errcode='22023',message='compare_v2: producer emission payload is invalid';
  end if;
  select count(distinct selector->>'selector_id') into v_unique
  from jsonb_array_elements(p_selector_outputs->'selectors') selector;
  select count(*) into v_ready from jsonb_array_elements(p_selector_outputs->'selectors') selector
  where selector->>'selector_id' in ('btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo')
    and selector->>'computation_status'='COMPUTED' and selector->>'product_status'='READY';
  if v_unique<>59 or v_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: producer output is not a complete app-servable emission';
  end if;
  select count(distinct selector->>'selector_id'),count(*) filter (
    where selector->>'selector_id' in (
      'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
      'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under')
      and selector->>'computation_status'='COMPUTED' and selector->>'product_status'='READY'
      and selector->>'derivation_contract'='compare_v2_wave1_selector_v1'
      and jsonb_typeof(selector->'value')='object'
  ) into v_wave1_unique,v_wave1_ready
  from jsonb_array_elements(p_selector_outputs->'wave1_selectors') selector;
  if v_wave1_unique<>8 or v_wave1_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: incomplete Wave 1 selector output';
  end if;
  select * into v_pa from compare_v2.producer_claim_attempts
  where claim_attempt_id=p_claim_attempt_id for update;
  select * into v_claim from compare_v2.producer_claims
  where producer_claim_id=v_pa.producer_claim_id for update;
  if not found or v_pa.state<>'SCORER_SUCCEEDED' or v_claim.state<>'RUNNING'
    or v_claim.current_claim_attempt_id<>v_pa.claim_attempt_id then
    raise exception using errcode='55000',message='compare_v2: producer emission attempt is not authorized';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_fixture:'||v_claim.fixture_id::text,0));
  select * into strict v_batch from compare_v2.producer_batches where batch_id=v_pa.batch_id;
  select * into strict v_attempt from compare_v2.forecast_inference_attempts where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_source from compare_v2.forecast_inference_attempt_source_sets where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_release from compare_v2.producer_releases
  where producer_release_id=v_batch.producer_release_id;
  if v_release.producer_release_id not in ('compare_v2_producer_1_1_0','compare_v2_producer_1_1_1')
    or v_release.app_release_key<>'compare_v2_app_v2'
    or v_attempt.deployment_manifest_hash<>v_release.deployment_manifest_hash
    or v_attempt.deployment_manifest_internal_hash<>v_release.deployment_manifest_internal_hash
    or v_attempt.selector_registry_hash<>v_release.selector_registry_hash
    or v_attempt.source_dependency_manifest_hash<>v_release.source_dependency_manifest_hash
    or v_attempt.bridge_provenance_hash<>v_release.bridge_provenance_hash
    or v_attempt.universe_version<>v_release.universe_version then
    raise exception using errcode='22023',message='compare_v2: Wave 1 execution release identity mismatch';
  end if;
  select event_time into v_kickoff from compare_v2.availability_ledger where id=v_claim.schedule_ledger_id;
  if clock_timestamp()>=v_kickoff or v_source.source_revision_set_hash<>v_claim.source_revision_set_hash then
    raise exception using errcode='22023',message='compare_v2: producer emission violates frozen prospective state';
  end if;
  insert into compare_v2.forecast_emissions(
    fixture_id,attempt_id,availability_cutoff_at,feature_snapshot_id,source_revision_set_hash,
    deployment_manifest_hash,contract_registry_hash,universe_version,availability_status,
    selector_status_summary,availability_notes,bridge_provenance_hash,
    deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,
    provenance_root_hash,selector_outputs
  ) values (
    v_claim.fixture_id,v_attempt.attempt_id,v_attempt.availability_cutoff_at,v_source.feature_snapshot_id,
    v_source.source_revision_set_hash,v_release.deployment_manifest_hash,v_release.selector_registry_hash,
    v_release.universe_version,'AVAILABILITY_CERTIFIED',p_selector_status_summary,p_availability_notes,
    v_release.bridge_provenance_hash,v_release.deployment_manifest_internal_hash,v_release.selector_registry_hash,
    v_release.source_dependency_manifest_hash,p_provenance_root_hash,p_selector_outputs
  ) returning emission_id into v_emission;
  insert into compare_v2.forecast_emission_events(emission_id,event_type) values(v_emission,'created');
  insert into compare_v2.forecast_emission_feature_lineage(emission_id,feature_key,source_revision_set_hash)
  values(v_emission,'compare_v2:producer_feature_snapshot_root',v_source.source_revision_set_hash);

  insert into compare_v2.forecast_emission_events(emission_id,event_type,reason)
  select e.emission_id,'invalidated','superseded_by:'||v_emission::text
  from compare_v2.forecast_emissions e
  join compare_v2.producer_claims previous_claim
    on previous_claim.emission_id=e.emission_id
   and previous_claim.producer_release_id in (
     'compare_v2_producer_1_0_0','compare_v2_producer_1_1_0','compare_v2_producer_1_1_1'
   )
  join lateral (
    select ev.event_type from compare_v2.forecast_emission_events ev
    where ev.emission_id=e.emission_id order by ev.recorded_at desc,ev.id desc limit 1
  ) lifecycle on lifecycle.event_type='created'
  where e.emission_id<>v_emission and e.fixture_id=v_claim.fixture_id;

  select markets into v_markets
  from public.get_compare_v2_fixture_payload_v2(v_claim.fixture_id)
  where emission_id=v_emission and readiness='READY';
  if not found
    or not (v_markets ?& array[
      'btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo',
      'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
      'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under'])
    or jsonb_path_exists(v_markets,'$.** ? (@ == null)')
    or jsonb_array_length(v_markets->'uo_match'->'lines')<>5
    or jsonb_array_length(v_markets->'uo_team'->'lines')<>10
    or jsonb_array_length(v_markets->'multigol_match'->'ranges')<>14
    or jsonb_array_length(v_markets->'multigol_team'->'ranges')<>28
    or jsonb_array_length(v_markets->'c22_2t_1x2_uo'->'outcomes')<>18
    or jsonb_array_length(v_markets->'uo_match_1h'->'lines')<>3
    or jsonb_array_length(v_markets->'uo_team_1h'->'lines')<>4
    or jsonb_array_length(v_markets->'c06_gng_uo'->'outcomes')<>20
    or jsonb_array_length(v_markets->'c16_uo_home_away'->'outcomes')<>20
    or jsonb_array_length(v_markets->'cc_goal_or_over'->'lines')<>5
    or jsonb_array_length(v_markets->'cc_goal_or_under'->'lines')<>5
    or jsonb_array_length(v_markets->'cc_nogoal_or_over'->'lines')<>5
    or jsonb_array_length(v_markets->'cc_nogoal_or_under'->'lines')<>5 then
    raise exception using errcode='22023',message='compare_v2: producer emission fails the app serving contract';
  end if;

  update compare_v2.producer_claim_attempts set state='SUCCEEDED',finished_at=clock_timestamp()
  where claim_attempt_id=p_claim_attempt_id;
  update compare_v2.producer_claims set state='SUCCEEDED',emission_id=v_emission,
    lease_expires_at=null,completed_at=clock_timestamp() where producer_claim_id=v_claim.producer_claim_id;
  return v_emission;
end $$;

revoke all on function compare_v2.producer_claim_authorized_cross_release_retry(uuid,uuid)
from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
revoke all on function compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)
from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_claim_authorized_cross_release_retry(uuid,uuid)
to compare_v2_producer_runtime;
grant execute on function compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)
to compare_v2_producer_runtime;

reset role;

revoke all on table compare_v2.producer_cross_release_retry_authorizations
from public,anon,authenticated,service_role,compare_v2_producer_runtime,compare_v2_producer_runner_login;
revoke all on function compare_v2.authorize_producer_cross_release_retry(uuid,text,text)
from public,anon,authenticated,service_role,compare_v2_producer_runtime,compare_v2_producer_runner_login;

commit;
