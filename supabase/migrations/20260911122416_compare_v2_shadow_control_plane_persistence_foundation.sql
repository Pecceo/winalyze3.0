begin;

-- Phase 7.7B1 is an additive, inert foundation.  No event is inserted by this
-- migration: shadow remains OFF until an explicitly governed future action.
set local lock_timeout = '5s';

create table compare_v2.shadow_control_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('SHADOW_ENABLED','SHADOW_DISABLED','KILL_SWITCHED')),
  mode text not null check (mode in ('OFF','CANARY')),
  canary_config jsonb not null default '{}'::jsonb check (jsonb_typeof(canary_config)='object'),
  provenance jsonb not null check (jsonb_typeof(provenance)='object'),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by name not null default session_user
);

create table compare_v2.shadow_readiness_governance_events (
  id bigint generated always as identity primary key,
  subject text not null check (subject in (
    'SCHEDULE_CAPTURE','FIXTURE_STATISTICS_CAPTURE','RESULT_CAPTURE',
    'RESULT_SCORE_PROPAGATION','AVAILABILITY_CUTOFF_LIFECYCLE',
    'BRIDGE_PROVENANCE','PACKAGE_INTEGRITY','REGISTRY_INTEGRITY',
    'SOURCE_DEPENDENCY_CLOSURE','SERVICE_ROLE_ROTATION'
  )),
  event_type text not null check (event_type in ('APPROVED','REVOKED')),
  evidence jsonb not null check (jsonb_typeof(evidence)='object'),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by name not null default session_user
);

create index shadow_control_events_latest_idx on compare_v2.shadow_control_events(id desc);
create index shadow_readiness_governance_events_latest_idx
  on compare_v2.shadow_readiness_governance_events(subject,id desc);

-- Extend the existing immutable lifecycle instead of introducing duplicate
-- shadow attempt/emission tables. Legacy rows remain nullable and unchanged.
alter table compare_v2.forecast_inference_attempts
  add column if not exists shadow_candidate_key text,
  add column if not exists shadow_control_event_id bigint references compare_v2.shadow_control_events(id) on delete restrict,
  add column if not exists bridge_provenance_hash text,
  add column if not exists deployment_manifest_internal_hash text,
  add column if not exists selector_registry_hash text,
  add column if not exists source_dependency_manifest_hash text,
  add column if not exists requested_source_revision_set_hash text references compare_v2.availability_source_sets(source_revision_set_hash) on delete restrict,
  add column if not exists explicit_retry_token text;

alter table compare_v2.forecast_emissions
  add column if not exists bridge_provenance_hash text,
  add column if not exists deployment_manifest_internal_hash text,
  add column if not exists selector_registry_hash text,
  add column if not exists source_dependency_manifest_hash text,
  add column if not exists provenance_root_hash text,
  add column if not exists selector_outputs jsonb;

alter table compare_v2.forecast_inference_attempts
  add constraint forecast_inference_attempts_shadow_candidate_key_check
  check (shadow_candidate_key is null or shadow_candidate_key ~ '^[0-9a-f]{64}$') not valid,
  add constraint forecast_inference_attempts_shadow_hashes_check
  check (
    shadow_candidate_key is null or (
      bridge_provenance_hash ~ '^[0-9a-f]{64}$' and
      deployment_manifest_internal_hash ~ '^[0-9a-f]{64}$' and
      selector_registry_hash ~ '^[0-9a-f]{64}$' and
      source_dependency_manifest_hash ~ '^[0-9a-f]{64}$'
    )
  ) not valid;
alter table compare_v2.forecast_emissions
  add constraint forecast_emissions_shadow_hashes_check
  check (
    attempt_id is null or (
      bridge_provenance_hash ~ '^[0-9a-f]{64}$' and
      deployment_manifest_internal_hash ~ '^[0-9a-f]{64}$' and
      selector_registry_hash ~ '^[0-9a-f]{64}$' and
      source_dependency_manifest_hash ~ '^[0-9a-f]{64}$' and
      provenance_root_hash ~ '^[0-9a-f]{64}$' and
      jsonb_typeof(selector_outputs) = 'object'
    )
  ) not valid;
create unique index forecast_inference_attempts_shadow_candidate_key_unique
  on compare_v2.forecast_inference_attempts(shadow_candidate_key)
  where shadow_candidate_key is not null;
create index forecast_inference_attempts_shadow_control_idx
  on compare_v2.forecast_inference_attempts(shadow_control_event_id,created_at);

-- Created under the dedicated function owner below. A distinct append-only
-- outcome stream keeps a failed attempt separate from an emission.
grant usage, create on schema compare_v2 to winai_function_owner;
grant references on compare_v2.forecast_inference_attempts to winai_function_owner;
create table compare_v2.shadow_attempt_outcomes (
  id bigint generated always as identity primary key,
  attempt_id uuid not null references compare_v2.forecast_inference_attempts(attempt_id) on delete restrict,
  outcome text not null check (outcome in (
    'SCORER_READY','AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION',
    'SCORER_FAILURE','PACKAGE_MISMATCH','PROVENANCE_MISMATCH',
    'KICKOFF_CROSSED','PERSISTENCE_FAILURE','SCORER_SUCCEEDED','EMISSION_PERSISTED'
  )),
  reason_codes jsonb not null default '[]'::jsonb check (jsonb_typeof(reason_codes)='array'),
  provenance jsonb not null default '{}'::jsonb check (jsonb_typeof(provenance)='object'),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by name not null default session_user,
  unique(attempt_id,outcome)
);
create index shadow_attempt_outcomes_attempt_time_idx
  on compare_v2.shadow_attempt_outcomes(attempt_id,recorded_at,id);

alter table compare_v2.shadow_control_events enable row level security;
alter table compare_v2.shadow_readiness_governance_events enable row level security;
alter table compare_v2.shadow_attempt_outcomes enable row level security;
alter table compare_v2.shadow_control_events owner to winai_function_owner;
alter table compare_v2.shadow_readiness_governance_events owner to winai_function_owner;
alter table compare_v2.shadow_attempt_outcomes owner to winai_function_owner;

-- SECURITY DEFINER functions below execute as winai_function_owner. That role
-- gets only the narrowly required private-schema access; clients get none.
grant usage, create on schema compare_v2 to winai_function_owner;
grant usage on schema extensions to winai_function_owner;
grant execute on function extensions.digest(bytea,text) to winai_function_owner;
grant select on compare_v2.availability_ledger,
  compare_v2.availability_revision_events,
  compare_v2.availability_source_sets,compare_v2.availability_source_set_members,
  compare_v2.fixture_schedule_capture_control_events,compare_v2.fixture_statistics_capture_control_events,
  compare_v2.fixture_result_capture_control_events,
  compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets,
  compare_v2.forecast_emissions,compare_v2.forecast_emission_events,
  compare_v2.forecast_emission_feature_lineage to winai_function_owner;
grant insert on compare_v2.availability_source_sets,compare_v2.availability_source_set_members,
  compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets,
  compare_v2.forecast_emissions,compare_v2.forecast_emission_events,
  compare_v2.forecast_emission_feature_lineage to winai_function_owner;
grant execute on function compare_v2.reject_mutation(),compare_v2.canonical_jsonb_sha256(jsonb),
  compare_v2.availability_revision_is_certified(bigint,timestamptz),compare_v2.availability_revision_as_of(text,text,timestamptz),compare_v2.register_availability_source_set(bigint[]),
  compare_v2.evaluate_availability_gate(text,timestamptz),compare_v2.capture_control_active_epoch(text),compare_v2.fixture_schedule_capture_active_epoch(),
  compare_v2.fixture_statistics_capture_active_epoch(),compare_v2.fixture_result_capture_active_epoch()
  to winai_function_owner;
drop policy if exists compare_v2_shadow_owner_ledger on compare_v2.availability_ledger;
create policy compare_v2_shadow_owner_ledger on compare_v2.availability_ledger
  for select to winai_function_owner using (true);
drop policy if exists compare_v2_shadow_owner_revision_events on compare_v2.availability_revision_events;
create policy compare_v2_shadow_owner_revision_events on compare_v2.availability_revision_events
  for select to winai_function_owner using (true);
drop policy if exists compare_v2_shadow_owner_schedule_capture_controls on compare_v2.fixture_schedule_capture_control_events;
create policy compare_v2_shadow_owner_schedule_capture_controls on compare_v2.fixture_schedule_capture_control_events
  for select to winai_function_owner using (true);
drop policy if exists compare_v2_shadow_owner_statistics_capture_controls on compare_v2.fixture_statistics_capture_control_events;
create policy compare_v2_shadow_owner_statistics_capture_controls on compare_v2.fixture_statistics_capture_control_events
  for select to winai_function_owner using (true);
drop policy if exists compare_v2_shadow_owner_result_capture_controls on compare_v2.fixture_result_capture_control_events;
create policy compare_v2_shadow_owner_result_capture_controls on compare_v2.fixture_result_capture_control_events
  for select to winai_function_owner using (true);
drop policy if exists compare_v2_shadow_owner_source_sets on compare_v2.availability_source_sets;
create policy compare_v2_shadow_owner_source_sets on compare_v2.availability_source_sets
  for all to winai_function_owner using (true) with check (true);
drop policy if exists compare_v2_shadow_owner_source_set_members on compare_v2.availability_source_set_members;
create policy compare_v2_shadow_owner_source_set_members on compare_v2.availability_source_set_members
  for all to winai_function_owner using (true) with check (true);
drop policy if exists compare_v2_shadow_owner_attempts on compare_v2.forecast_inference_attempts;
create policy compare_v2_shadow_owner_attempts on compare_v2.forecast_inference_attempts
  for all to winai_function_owner using (true) with check (true);
drop policy if exists compare_v2_shadow_owner_attempt_source_sets on compare_v2.forecast_inference_attempt_source_sets;
create policy compare_v2_shadow_owner_attempt_source_sets on compare_v2.forecast_inference_attempt_source_sets
  for all to winai_function_owner using (true) with check (true);
drop policy if exists compare_v2_shadow_owner_emissions on compare_v2.forecast_emissions;
create policy compare_v2_shadow_owner_emissions on compare_v2.forecast_emissions
  for all to winai_function_owner using (true) with check (true);
drop policy if exists compare_v2_shadow_owner_emission_events on compare_v2.forecast_emission_events;
create policy compare_v2_shadow_owner_emission_events on compare_v2.forecast_emission_events
  for all to winai_function_owner using (true) with check (true);
drop policy if exists compare_v2_shadow_owner_emission_lineage on compare_v2.forecast_emission_feature_lineage;
create policy compare_v2_shadow_owner_emission_lineage on compare_v2.forecast_emission_feature_lineage
  for all to winai_function_owner using (true) with check (true);

set local role winai_function_owner;

create or replace function compare_v2.shadow_valid_artifact(p_artifact jsonb)
returns boolean
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select jsonb_typeof(p_artifact) = 'object'
    and p_artifact ?& array[
      'bridge_sha256','deployment_manifest_sha256','deployment_manifest_internal_hash',
      'selector_registry_sha256','source_dependency_manifest_sha256','universe_version'
    ]
    and coalesce(p_artifact->>'bridge_sha256','') ~ '^[0-9a-f]{64}$'
    and coalesce(p_artifact->>'deployment_manifest_sha256','') ~ '^[0-9a-f]{64}$'
    and coalesce(p_artifact->>'deployment_manifest_internal_hash','') ~ '^[0-9a-f]{64}$'
    and coalesce(p_artifact->>'selector_registry_sha256','') ~ '^[0-9a-f]{64}$'
    and coalesce(p_artifact->>'source_dependency_manifest_sha256','') ~ '^[0-9a-f]{64}$'
    and length(btrim(coalesce(p_artifact->>'universe_version',''))) > 0
$$;

create or replace function compare_v2.shadow_valid_canary_config(p_config jsonb)
returns boolean
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select compare_v2.shadow_valid_artifact(p_config)
    and p_config->>'mode' = 'CANARY'
    and coalesce(p_config->>'max_targets_per_run','') = '1'
    and coalesce(p_config->>'max_attempts_per_run','') = '1'
    and coalesce(p_config->>'max_valid_emissions_per_run','') = '1'
    and coalesce(p_config->>'concurrency','') = '1'
    and coalesce(p_config->>'timeout_seconds','') = '120'
$$;

create or replace function compare_v2.shadow_current_control_state()
returns jsonb
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  with latest as (
    select * from compare_v2.shadow_control_events order by id desc limit 1
  ), latest_enable as (
    select * from compare_v2.shadow_control_events
    where event_type='SHADOW_ENABLED' order by id desc limit 1
  )
  select jsonb_build_object(
    'enabled',coalesce((select event_type='SHADOW_ENABLED' from latest),false),
    'mode',coalesce((select mode from latest),'OFF'),
    'kill_switch_active',coalesce((select event_type='KILL_SWITCHED' from latest),false),
    'control_event_id',(select id from latest_enable),
    'canary_config',coalesce((select canary_config from latest_enable),'{}'::jsonb)
  )
$$;

create or replace function compare_v2.shadow_subject_approved(p_subject text)
returns boolean
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  select coalesce((
    select event_type='APPROVED'
    from compare_v2.shadow_readiness_governance_events
    where subject=p_subject
    order by id desc limit 1
  ),false)
$$;

create or replace function compare_v2.shadow_readiness_gate(p_artifact jsonb)
returns jsonb
language sql stable security definer
set search_path = compare_v2, pg_temp
as $$
  with requirements(requirement,passed) as (
    values
      ('SCHEDULE_CAPTURE_ACTIVE',compare_v2.fixture_schedule_capture_active_epoch() is not null),
      ('FIXTURE_STATISTICS_CAPTURE_ACTIVE',compare_v2.fixture_statistics_capture_active_epoch() is not null),
      ('RESULT_CAPTURE_ACTIVE',compare_v2.fixture_result_capture_active_epoch() is not null),
      ('SCHEDULE_CAPTURE_APPROVED',compare_v2.shadow_subject_approved('SCHEDULE_CAPTURE')),
      ('FIXTURE_STATISTICS_CAPTURE_APPROVED',compare_v2.shadow_subject_approved('FIXTURE_STATISTICS_CAPTURE')),
      ('RESULT_CAPTURE_APPROVED',compare_v2.shadow_subject_approved('RESULT_CAPTURE')),
      ('RESULT_SCORE_PROPAGATION_APPROVED',compare_v2.shadow_subject_approved('RESULT_SCORE_PROPAGATION')),
      ('AVAILABILITY_CUTOFF_LIFECYCLE_APPROVED',compare_v2.shadow_subject_approved('AVAILABILITY_CUTOFF_LIFECYCLE')),
      ('BRIDGE_PROVENANCE_APPROVED',compare_v2.shadow_subject_approved('BRIDGE_PROVENANCE')),
      ('PACKAGE_INTEGRITY_APPROVED',compare_v2.shadow_subject_approved('PACKAGE_INTEGRITY')),
      ('REGISTRY_INTEGRITY_APPROVED',compare_v2.shadow_subject_approved('REGISTRY_INTEGRITY')),
      ('SOURCE_DEPENDENCY_CLOSURE_APPROVED',compare_v2.shadow_subject_approved('SOURCE_DEPENDENCY_CLOSURE')),
      ('SERVICE_ROLE_ROTATION_APPROVED',compare_v2.shadow_subject_approved('SERVICE_ROLE_ROTATION')),
      ('ARTIFACT_SHAPE_VALID',compare_v2.shadow_valid_artifact(p_artifact))
  )
  select jsonb_build_object(
    'status',case when bool_and(passed) then 'PASS' else 'BLOCKED' end,
    'failed_requirements',coalesce(jsonb_agg(requirement order by requirement) filter(where not passed),'[]'::jsonb)
  ) from requirements
$$;

create or replace function compare_v2.shadow_record_readiness_governance_event(
  p_subject text,p_event_type text,p_evidence jsonb
)
returns bigint
language plpgsql security definer
set search_path = compare_v2, pg_temp
as $$
declare v_id bigint;
begin
  if p_subject not in (
    'SCHEDULE_CAPTURE','FIXTURE_STATISTICS_CAPTURE','RESULT_CAPTURE',
    'RESULT_SCORE_PROPAGATION','AVAILABILITY_CUTOFF_LIFECYCLE',
    'BRIDGE_PROVENANCE','PACKAGE_INTEGRITY','REGISTRY_INTEGRITY',
    'SOURCE_DEPENDENCY_CLOSURE','SERVICE_ROLE_ROTATION'
  ) or p_event_type not in ('APPROVED','REVOKED')
     or jsonb_typeof(p_evidence)<>'object'
     or not (p_evidence ?& array['operator_action_ref','evidence_ref']) then
    raise exception using errcode='22023',message='compare_v2: shadow governance evidence is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_governance:'||p_subject,0));
  insert into compare_v2.shadow_readiness_governance_events(subject,event_type,evidence)
  values(p_subject,p_event_type,p_evidence) returning id into v_id;
  return v_id;
end;
$$;

create or replace function compare_v2.shadow_record_control_event(
  p_event_type text,p_canary_config jsonb,p_provenance jsonb
)
returns bigint
language plpgsql security definer
set search_path = compare_v2, pg_temp
as $$
declare v_id bigint; v_gate jsonb;
begin
  if p_event_type not in ('SHADOW_ENABLED','SHADOW_DISABLED','KILL_SWITCHED')
     or jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023',message='compare_v2: shadow control provenance is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_control',0));
  if p_event_type='SHADOW_ENABLED' then
    if not compare_v2.shadow_valid_canary_config(p_canary_config) then
      raise exception using errcode='22023',message='compare_v2: shadow control requires frozen CANARY v1 config';
    end if;
    v_gate:=compare_v2.shadow_readiness_gate(p_canary_config);
    if v_gate->>'status'<>'PASS' then
      raise exception using errcode='22023',message='compare_v2: shadow hard activation gate is blocked';
    end if;
    insert into compare_v2.shadow_control_events(event_type,mode,canary_config,provenance)
    values('SHADOW_ENABLED','CANARY',p_canary_config,p_provenance) returning id into v_id;
  else
    insert into compare_v2.shadow_control_events(event_type,mode,canary_config,provenance)
    values(p_event_type,'OFF','{}'::jsonb,p_provenance) returning id into v_id;
  end if;
  return v_id;
end;
$$;

create or replace function compare_v2.shadow_assert_execution_gate(p_artifact jsonb)
returns bigint
language plpgsql security definer
set search_path = compare_v2, pg_temp
as $$
declare v_control jsonb; v_gate jsonb; v_config jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_execution',0));
  v_control:=compare_v2.shadow_current_control_state();
  if not coalesce((v_control->>'enabled')::boolean,false)
     or coalesce((v_control->>'kill_switch_active')::boolean,true)
     or v_control->>'mode'<>'CANARY' then
    raise exception using errcode='55000',message='compare_v2: shadow execution is disabled or killed';
  end if;
  v_config:=v_control->'canary_config';
  -- Begin-attempt carries the full frozen CANARY config; emission reconstructs
  -- only the immutable artifact binding from its attempt. Both forms are
  -- admitted only when every artifact value matches the enabled control event.
  if not compare_v2.shadow_valid_artifact(p_artifact)
     or p_artifact->>'bridge_sha256' is distinct from v_config->>'bridge_sha256'
     or p_artifact->>'deployment_manifest_sha256' is distinct from v_config->>'deployment_manifest_sha256'
     or p_artifact->>'deployment_manifest_internal_hash' is distinct from v_config->>'deployment_manifest_internal_hash'
     or p_artifact->>'selector_registry_sha256' is distinct from v_config->>'selector_registry_sha256'
     or p_artifact->>'source_dependency_manifest_sha256' is distinct from v_config->>'source_dependency_manifest_sha256'
     or p_artifact->>'universe_version' is distinct from v_config->>'universe_version' then
    raise exception using errcode='22023',message='compare_v2: shadow artifact binding differs from enabled canary config';
  end if;
  v_gate:=compare_v2.shadow_readiness_gate(p_artifact);
  if v_gate->>'status'<>'PASS' then
    raise exception using errcode='55000',message='compare_v2: shadow hard activation gate is blocked';
  end if;
  return (v_control->>'control_event_id')::bigint;
end;
$$;

create or replace function compare_v2.shadow_insert_attempt_outcome(
  p_attempt_id uuid,p_outcome text,p_reason_codes jsonb,p_provenance jsonb,p_allow_initial boolean default false
)
returns void
language plpgsql security definer
set search_path = compare_v2, pg_temp
as $$
declare v_terminal boolean; v_has_success boolean; v_attempt_status text;
begin
  if p_outcome not in ('SCORER_READY','AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION','SCORER_FAILURE','PACKAGE_MISMATCH','PROVENANCE_MISMATCH','KICKOFF_CROSSED','PERSISTENCE_FAILURE','SCORER_SUCCEEDED','EMISSION_PERSISTED')
     or jsonb_typeof(p_reason_codes)<>'array' or jsonb_typeof(p_provenance)<>'object' then
    raise exception using errcode='22023',message='compare_v2: invalid shadow attempt outcome';
  end if;
  if p_outcome in ('SCORER_READY','AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION') and not p_allow_initial then
    raise exception using errcode='22023',message='compare_v2: initial shadow outcome is DB-owned';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_attempt:'||p_attempt_id::text,0));
  select exists(select 1 from compare_v2.shadow_attempt_outcomes where attempt_id=p_attempt_id and outcome in ('AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION','SCORER_FAILURE','PACKAGE_MISMATCH','PROVENANCE_MISMATCH','KICKOFF_CROSSED','PERSISTENCE_FAILURE','EMISSION_PERSISTED')) into v_terminal;
  if v_terminal then raise exception using errcode='22023',message='compare_v2: shadow attempt is terminal'; end if;
  if p_outcome='EMISSION_PERSISTED' then
    select exists(select 1 from compare_v2.shadow_attempt_outcomes where attempt_id=p_attempt_id and outcome='SCORER_SUCCEEDED') into v_has_success;
    if not v_has_success then raise exception using errcode='22023',message='compare_v2: emission requires scorer success'; end if;
  end if;
  if p_outcome='SCORER_SUCCEEDED' then
    select availability_status into v_attempt_status from compare_v2.forecast_inference_attempts where attempt_id=p_attempt_id;
    if v_attempt_status is distinct from 'AVAILABILITY_CERTIFIED' then
      raise exception using errcode='22023',message='compare_v2: scorer success requires availability-certified attempt';
    end if;
  end if;
  insert into compare_v2.shadow_attempt_outcomes(attempt_id,outcome,reason_codes,provenance)
  values(p_attempt_id,p_outcome,p_reason_codes,p_provenance);
end;
$$;

create or replace function compare_v2.begin_shadow_canary_attempt(
  p_fixture_id integer,
  p_source_ledger_ids bigint[],
  p_feature_snapshot_id text,
  p_artifact jsonb,
  p_explicit_retry_token text default null,
  p_provenance jsonb default '{}'::jsonb
)
returns table(attempt_id uuid,availability_status text,reason_codes jsonb,duplicate_suppressed boolean)
language plpgsql security definer
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_cutoff timestamptz:=clock_timestamp(); v_control_id bigint; v_schedule compare_v2.availability_ledger%rowtype;
  v_source_hash text; v_gate jsonb; v_status text; v_reasons jsonb:='[]'::jsonb;
  v_candidate text; v_existing compare_v2.forecast_inference_attempts%rowtype;
  v_attempt compare_v2.forecast_inference_attempts%rowtype; v_config jsonb; v_count integer; v_max integer;
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'runner_invocation_ref') then
    raise exception using errcode='22023',message='compare_v2: shadow attempt provenance is incomplete';
  end if;
  v_control_id:=compare_v2.shadow_assert_execution_gate(p_artifact);
  select * into v_schedule from compare_v2.availability_revision_as_of('fixture_schedule','fixture:'||p_fixture_id,v_cutoff);
  if v_schedule.id is null then
    v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('TARGET_SCHEDULE_NOT_CERTIFIED_AS_OF_CUTOFF');
  elsif v_schedule.event_time<=v_cutoff then
    v_status:='AVAILABILITY_VIOLATION'; v_reasons:=jsonb_build_array('TARGET_KICKOFF_NOT_FUTURE_AT_CUTOFF');
  elsif p_source_ledger_ids is null or cardinality(p_source_ledger_ids)=0 then
    v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('SOURCE_SET_NOT_PROVIDED');
  else
    v_source_hash:=compare_v2.register_availability_source_set(p_source_ledger_ids);
    if not exists(select 1 from compare_v2.availability_source_set_members where source_revision_set_hash=v_source_hash and ledger_id=v_schedule.id) then
      v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('TARGET_SCHEDULE_MISSING_FROM_SOURCE_SET');
    elsif exists(
      select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id
      where m.source_revision_set_hash=v_source_hash and l.id<>v_schedule.id and l.event_time>=v_schedule.event_time
    ) then
      v_status:='AVAILABILITY_VIOLATION'; v_reasons:=jsonb_build_array('SPORTS_TIME_SOURCE_NOT_BEFORE_TARGET_KICKOFF');
    else
      v_gate:=compare_v2.evaluate_availability_gate(v_source_hash,v_cutoff);
      v_status:=v_gate->>'status';
      if v_status='AVAILABILITY_CERTIFIED' and (
        not exists(select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.source_type='fixture_result')
        or not exists(select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.source_type='fixture_statistics_ft')
      ) then
        v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('REQUIRED_HISTORICAL_SOURCE_TYPE_MISSING');
      elsif v_status<>'AVAILABILITY_CERTIFIED' then
        v_reasons:=jsonb_build_array('SOURCE_SET_'||v_status);
      end if;
    end if;
  end if;
  v_candidate:=compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'fixture_id',p_fixture_id,'schedule_ledger_id',v_schedule.id,'source_set_hash',v_source_hash,
    'artifact',p_artifact,'explicit_retry_token',p_explicit_retry_token
  ));
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_candidate:'||v_candidate,0));
  select * into v_existing from compare_v2.forecast_inference_attempts where shadow_candidate_key=v_candidate;
  if found then
    return query select v_existing.attempt_id,v_existing.availability_status,v_existing.reason_codes,true;
    return;
  end if;
  -- Idempotent polling is checked before consuming a CANARY attempt slot.
  -- Otherwise the first valid attempt would make an identical poll fail
  -- rather than return its immutable attempt.
  v_config:=compare_v2.shadow_current_control_state()->'canary_config';
  v_max:=(v_config->>'max_attempts_per_run')::integer;
  select count(*) into v_count from compare_v2.forecast_inference_attempts where shadow_control_event_id=v_control_id;
  if v_count>=v_max then raise exception using errcode='55000',message='compare_v2: canary attempt limit reached'; end if;
  insert into compare_v2.forecast_inference_attempts(
    fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,deployment_manifest_hash,contract_registry_hash,universe_version,
    availability_status,reason_codes,shadow_candidate_key,shadow_control_event_id,bridge_provenance_hash,
    deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,requested_source_revision_set_hash,explicit_retry_token
  ) values (
    p_fixture_id,v_cutoff,v_schedule.id,p_artifact->>'deployment_manifest_sha256',p_artifact->>'selector_registry_sha256',p_artifact->>'universe_version',
    v_status,v_reasons,v_candidate,v_control_id,p_artifact->>'bridge_sha256',p_artifact->>'deployment_manifest_internal_hash',
    p_artifact->>'selector_registry_sha256',p_artifact->>'source_dependency_manifest_sha256',v_source_hash,p_explicit_retry_token
  ) returning * into v_attempt;
  if v_status='AVAILABILITY_CERTIFIED' then
    if length(btrim(coalesce(p_feature_snapshot_id,'')))=0 then
      raise exception using errcode='22023',message='compare_v2: certified shadow attempt requires feature snapshot id';
    end if;
    insert into compare_v2.forecast_inference_attempt_source_sets(attempt_id,source_revision_set_hash,feature_snapshot_id)
    values(v_attempt.attempt_id,v_source_hash,p_feature_snapshot_id);
    perform compare_v2.shadow_insert_attempt_outcome(v_attempt.attempt_id,'SCORER_READY','[]'::jsonb,p_provenance,true);
  else
    perform compare_v2.shadow_insert_attempt_outcome(v_attempt.attempt_id,v_status,v_reasons,p_provenance,true);
  end if;
  return query select v_attempt.attempt_id,v_attempt.availability_status,v_attempt.reason_codes,false;
end;
$$;

create or replace function compare_v2.record_shadow_attempt_outcome(
  p_attempt_id uuid,p_outcome text,p_reason_codes jsonb default '[]'::jsonb,p_provenance jsonb default '{}'::jsonb
)
returns void
language plpgsql security definer
set search_path = compare_v2, pg_temp
as $$
begin
  perform compare_v2.shadow_insert_attempt_outcome(p_attempt_id,p_outcome,p_reason_codes,p_provenance,false);
end;
$$;

create or replace function compare_v2.persist_shadow_canary_emission(
  p_attempt_id uuid,p_selector_outputs jsonb,p_selector_status_summary jsonb,
  p_availability_notes jsonb,p_provenance_root_hash text,p_provenance jsonb
)
returns uuid
language plpgsql security definer
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_attempt compare_v2.forecast_inference_attempts%rowtype; v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
  v_artifact jsonb; v_control_id bigint; v_timeout integer; v_emission uuid; v_kickoff timestamptz;
begin
  if jsonb_typeof(p_selector_outputs)<>'object' or jsonb_typeof(p_selector_status_summary)<>'object'
     or jsonb_typeof(p_availability_notes)<>'array' or jsonb_typeof(p_provenance)<>'object'
     or coalesce(p_provenance_root_hash,'') !~ '^[0-9a-f]{64}$'
     or jsonb_typeof(p_selector_outputs->'selectors')<>'array'
     or jsonb_array_length(p_selector_outputs->'selectors')<>59 then
    raise exception using errcode='22023',message='compare_v2: shadow emission payload is invalid';
  end if;
  -- Attempts are append-only, so a row lock is neither needed nor desirable:
  -- it would require widening the dedicated function owner's UPDATE privilege.
  select * into v_attempt from compare_v2.forecast_inference_attempts where attempt_id=p_attempt_id;
  if not found then raise exception using errcode='22023',message='compare_v2: shadow attempt not found'; end if;
  v_artifact:=jsonb_build_object(
    'bridge_sha256',v_attempt.bridge_provenance_hash,
    'deployment_manifest_sha256',v_attempt.deployment_manifest_hash,
    'deployment_manifest_internal_hash',v_attempt.deployment_manifest_internal_hash,
    'selector_registry_sha256',v_attempt.selector_registry_hash,
    'source_dependency_manifest_sha256',v_attempt.source_dependency_manifest_hash,
    'universe_version',v_attempt.universe_version
  );
  v_control_id:=compare_v2.shadow_assert_execution_gate(v_artifact);
  if v_control_id<>v_attempt.shadow_control_event_id then raise exception using errcode='22023',message='compare_v2: shadow control session changed'; end if;
  v_timeout:=((compare_v2.shadow_current_control_state()->'canary_config')->>'timeout_seconds')::integer;
  select (payload->>'kickoff_at')::timestamptz into v_kickoff from compare_v2.availability_ledger where id=v_attempt.frozen_schedule_ledger_id;
  if v_kickoff is null or clock_timestamp()>=v_kickoff then
    perform compare_v2.shadow_insert_attempt_outcome(p_attempt_id,'KICKOFF_CROSSED',jsonb_build_array('KICKOFF_CROSSED_BEFORE_EMISSION'),p_provenance,false);
    return null;
  elsif clock_timestamp()>v_attempt.created_at+make_interval(secs=>v_timeout) then
    perform compare_v2.shadow_insert_attempt_outcome(p_attempt_id,'KICKOFF_CROSSED',jsonb_build_array('CANARY_TIMEOUT_EXCEEDED'),p_provenance,false);
    return null;
  end if;
  if v_attempt.availability_status<>'AVAILABILITY_CERTIFIED' then raise exception using errcode='22023',message='compare_v2: shadow emission requires availability-certified attempt'; end if;
  select * into v_source from compare_v2.forecast_inference_attempt_source_sets where attempt_id=p_attempt_id;
  if not found then raise exception using errcode='22023',message='compare_v2: shadow emission requires frozen source set'; end if;
  if not exists(select 1 from compare_v2.shadow_attempt_outcomes where attempt_id=p_attempt_id and outcome='SCORER_SUCCEEDED') then
    raise exception using errcode='22023',message='compare_v2: shadow emission requires scorer success outcome';
  end if;
  if (select count(*) from compare_v2.forecast_emissions e join compare_v2.forecast_inference_attempts a on a.attempt_id=e.attempt_id where a.shadow_control_event_id=v_control_id) >= ((compare_v2.shadow_current_control_state()->'canary_config')->>'max_valid_emissions_per_run')::integer then
    raise exception using errcode='55000',message='compare_v2: canary valid-emission limit reached';
  end if;
  insert into compare_v2.forecast_emissions(
    fixture_id,attempt_id,availability_cutoff_at,feature_snapshot_id,source_revision_set_hash,deployment_manifest_hash,
    contract_registry_hash,universe_version,availability_status,selector_status_summary,availability_notes,
    bridge_provenance_hash,deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,
    provenance_root_hash,selector_outputs
  ) values (
    v_attempt.fixture_id,p_attempt_id,v_attempt.availability_cutoff_at,v_source.feature_snapshot_id,v_source.source_revision_set_hash,
    v_attempt.deployment_manifest_hash,v_attempt.contract_registry_hash,v_attempt.universe_version,'AVAILABILITY_CERTIFIED',
    p_selector_status_summary,p_availability_notes,v_attempt.bridge_provenance_hash,v_attempt.deployment_manifest_internal_hash,
    v_attempt.selector_registry_hash,v_attempt.source_dependency_manifest_hash,p_provenance_root_hash,p_selector_outputs
  ) returning emission_id into v_emission;
  insert into compare_v2.forecast_emission_events(emission_id,event_type) values(v_emission,'created');
  insert into compare_v2.forecast_emission_feature_lineage(emission_id,feature_key,source_revision_set_hash)
  values(v_emission,'compare_v2:shadow_feature_snapshot_root',v_source.source_revision_set_hash);
  perform compare_v2.shadow_insert_attempt_outcome(p_attempt_id,'EMISSION_PERSISTED','[]'::jsonb,p_provenance,false);
  return v_emission;
end;
$$;

create trigger trg_shadow_control_events_immutable_update before update on compare_v2.shadow_control_events for each row execute function compare_v2.reject_mutation();
create trigger trg_shadow_control_events_immutable_delete before delete on compare_v2.shadow_control_events for each row execute function compare_v2.reject_mutation();
create trigger trg_shadow_readiness_governance_events_immutable_update before update on compare_v2.shadow_readiness_governance_events for each row execute function compare_v2.reject_mutation();
create trigger trg_shadow_readiness_governance_events_immutable_delete before delete on compare_v2.shadow_readiness_governance_events for each row execute function compare_v2.reject_mutation();
create trigger trg_shadow_attempt_outcomes_immutable_update before update on compare_v2.shadow_attempt_outcomes for each row execute function compare_v2.reject_mutation();
create trigger trg_shadow_attempt_outcomes_immutable_delete before delete on compare_v2.shadow_attempt_outcomes for each row execute function compare_v2.reject_mutation();

reset role;

-- Only controlled RPCs can create or complete a shadow lifecycle. The generic
-- Phase 7.6 lifecycle remains as schema history but loses service-role write
-- access; this is safe because there are currently zero lifecycle rows/users.
revoke all on table compare_v2.shadow_control_events,compare_v2.shadow_readiness_governance_events,
  compare_v2.shadow_attempt_outcomes from public,anon,authenticated,service_role;
revoke insert,update,delete,truncate on table compare_v2.availability_source_sets,
  compare_v2.availability_source_set_members,compare_v2.forecast_inference_attempts,
  compare_v2.forecast_inference_attempt_source_sets,compare_v2.forecast_emissions,
  compare_v2.forecast_emission_events,compare_v2.forecast_emission_feature_lineage from service_role;
revoke execute on function compare_v2.register_availability_source_set(bigint[]),
  compare_v2.begin_forecast_inference_attempt(integer,text,text,text),
  compare_v2.bind_forecast_inference_attempt_source_set(uuid,text,text),
  compare_v2.complete_forecast_inference_attempt(uuid,jsonb,jsonb),
  compare_v2.create_forecast_emission(integer,text,text,text,text,text,text,jsonb,jsonb),
  compare_v2.attach_forecast_emission_feature_lineage(uuid,text,text) from service_role;
set local role winai_function_owner;
-- Readiness approvals and ON/OFF/KILL events deliberately remain DB-owner
-- operations. A service-role credential may execute a pre-authorized run, but
-- cannot turn shadow on, approve its own prerequisites, or clear a kill.
revoke all on function compare_v2.shadow_valid_artifact(jsonb),compare_v2.shadow_valid_canary_config(jsonb),
  compare_v2.shadow_current_control_state(),compare_v2.shadow_subject_approved(text),compare_v2.shadow_readiness_gate(jsonb),
  compare_v2.shadow_record_readiness_governance_event(text,text,jsonb),compare_v2.shadow_record_control_event(text,jsonb,jsonb),
  compare_v2.shadow_assert_execution_gate(jsonb),compare_v2.shadow_insert_attempt_outcome(uuid,text,jsonb,jsonb,boolean),
  compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb),
  compare_v2.record_shadow_attempt_outcome(uuid,text,jsonb,jsonb),
  compare_v2.persist_shadow_canary_emission(uuid,jsonb,jsonb,jsonb,text,jsonb)
  from public,anon,authenticated;
grant execute on function compare_v2.shadow_current_control_state(),compare_v2.shadow_readiness_gate(jsonb),
  compare_v2.begin_shadow_canary_attempt(integer,bigint[],text,jsonb,text,jsonb),
  compare_v2.record_shadow_attempt_outcome(uuid,text,jsonb,jsonb),
  compare_v2.persist_shadow_canary_emission(uuid,jsonb,jsonb,jsonb,text,jsonb)
  to service_role;
-- The only principals that can approve readiness or change ON/OFF/KILL state
-- are the database owner and the function owner. This is intentionally not a
-- service-role RPC so existing n8n service-role consumers cannot self-approve.
grant execute on function compare_v2.shadow_record_readiness_governance_event(text,text,jsonb),
  compare_v2.shadow_record_control_event(text,jsonb,jsonb)
  to postgres;
reset role;

set local role winai_function_owner;
comment on table compare_v2.shadow_control_events is
  'Append-only Compare V2 shadow control plane. Empty table means SHADOW_ENABLED=false and MODE=OFF.';
comment on table compare_v2.shadow_attempt_outcomes is
  'Append-only shadow attempt outcomes; failed attempts never become emissions.';
reset role;

commit;
