begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- Normal production is deliberately independent from bounded shadow state.
-- It has its own immutable release, finite batches, claims and retry ledger.
create table compare_v2.producer_releases (
  producer_release_id text primary key check (producer_release_id ~ '^[a-z0-9_]+$'),
  app_release_key text not null references compare_v2.app_serving_releases(release_key) on delete restrict,
  package_manifest_sha256 text not null check (package_manifest_sha256 ~ '^[0-9a-f]{64}$'),
  deployment_manifest_hash text not null check (deployment_manifest_hash ~ '^[0-9a-f]{64}$'),
  deployment_manifest_internal_hash text not null check (deployment_manifest_internal_hash ~ '^[0-9a-f]{64}$'),
  selector_registry_hash text not null check (selector_registry_hash ~ '^[0-9a-f]{64}$'),
  source_dependency_manifest_hash text not null check (source_dependency_manifest_hash ~ '^[0-9a-f]{64}$'),
  bridge_provenance_hash text not null check (bridge_provenance_hash ~ '^[0-9a-f]{64}$'),
  universe_version text not null,
  lookahead interval not null check (lookahead = interval '7 days'),
  max_attempts_per_cycle integer not null check (max_attempts_per_cycle = 3),
  max_claims_per_batch integer not null check (max_claims_per_batch > 0 and max_claims_per_batch <= 20),
  created_at timestamptz not null default clock_timestamp()
);

insert into compare_v2.producer_releases (
  producer_release_id,app_release_key,package_manifest_sha256,
  deployment_manifest_hash,deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,bridge_provenance_hash,universe_version,
  lookahead,max_attempts_per_cycle,max_claims_per_batch
) values (
  'compare_v2_producer_1_0_0','compare_v2_app_v1','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'e6c8a62c90cffb9ab02bf4e4122c669e9de79b201c654ba3867f431482b3961d',
  'future_winalyze_v1_excludes_27_390_486_609',interval '7 days',3,20
);

create table compare_v2.producer_batches (
  batch_id uuid primary key default extensions.gen_random_uuid(),
  producer_release_id text not null references compare_v2.producer_releases(producer_release_id) on delete restrict,
  cutoff_at timestamptz not null,
  lease_expires_at timestamptz not null,
  max_claims integer not null check (max_claims > 0 and max_claims <= 20),
  processed_count integer not null default 0 check (processed_count between 0 and max_claims),
  state text not null check (state in ('OPEN','COMPLETED','FAILED_RETRYABLE','FAILED_TERMINAL','ABANDONED')),
  created_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  check (lease_expires_at > cutoff_at),
  check ((state='OPEN' and completed_at is null) or (state<>'OPEN' and completed_at is not null))
);
create unique index producer_batches_one_open_release_idx
on compare_v2.producer_batches(producer_release_id) where state='OPEN';

create table compare_v2.producer_claims (
  producer_claim_id uuid primary key default extensions.gen_random_uuid(),
  producer_release_id text not null references compare_v2.producer_releases(producer_release_id) on delete restrict,
  fixture_id integer not null references public.fixtures(id) on delete restrict,
  generation_cycle_key text not null check (generation_cycle_key ~ '^[0-9a-f]{64}$'),
  schedule_ledger_id bigint not null references compare_v2.availability_ledger(id) on delete restrict,
  source_revision_set_hash text not null references compare_v2.availability_source_sets(source_revision_set_hash) on delete restrict,
  source_ledger_ids bigint[] not null check (cardinality(source_ledger_ids)>0),
  state text not null check (state in ('CLAIMED','RUNNING','SUCCEEDED','RETRYABLE_FAILED','TERMINAL_FAILED')),
  total_attempts integer not null default 0 check (total_attempts between 0 and 3),
  current_claim_attempt_id uuid,
  emission_id uuid references compare_v2.forecast_emissions(emission_id) on delete restrict,
  lease_expires_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  unique (fixture_id,producer_release_id,generation_cycle_key),
  check ((state='SUCCEEDED' and emission_id is not null and completed_at is not null)
      or (state='TERMINAL_FAILED' and emission_id is null and completed_at is not null)
      or (state in ('CLAIMED','RUNNING','RETRYABLE_FAILED') and emission_id is null and completed_at is null))
);
create index producer_claims_retry_idx
on compare_v2.producer_claims(producer_release_id,state,updated_at)
where state='RETRYABLE_FAILED';
create index producer_claims_fixture_idx
on compare_v2.producer_claims(fixture_id,producer_release_id,created_at desc);

create table compare_v2.producer_claim_attempts (
  claim_attempt_id uuid primary key default extensions.gen_random_uuid(),
  producer_claim_id uuid not null references compare_v2.producer_claims(producer_claim_id) on delete restrict,
  batch_id uuid not null references compare_v2.producer_batches(batch_id) on delete restrict,
  attempt_number integer not null check (attempt_number between 1 and 3),
  forecast_attempt_id uuid not null unique references compare_v2.forecast_inference_attempts(attempt_id) on delete restrict,
  state text not null check (state in ('RUNNING','SCORER_SUCCEEDED','SUCCEEDED','RETRYABLE_FAILED','TERMINAL_FAILED')),
  failure_classification text,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  unique (producer_claim_id,attempt_number),
  check ((state in ('RUNNING','SCORER_SUCCEEDED') and finished_at is null and failure_classification is null)
      or (state='SUCCEEDED' and finished_at is not null and failure_classification is null)
      or (state in ('RETRYABLE_FAILED','TERMINAL_FAILED') and finished_at is not null and failure_classification is not null))
);

alter table compare_v2.producer_claims
  add constraint producer_claims_current_attempt_fk
  foreign key (current_claim_attempt_id)
  references compare_v2.producer_claim_attempts(claim_attempt_id) on delete restrict;

create or replace function compare_v2.producer_release_immutable_guard()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
begin
  raise exception using errcode='55000',message='compare_v2: producer release is immutable';
end $$;

create or replace function compare_v2.producer_batch_update_guard()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
begin
  if new.batch_id<>old.batch_id
    or new.producer_release_id<>old.producer_release_id
    or new.cutoff_at<>old.cutoff_at
    or new.lease_expires_at<>old.lease_expires_at
    or new.max_claims<>old.max_claims
    or new.created_at<>old.created_at
    or new.processed_count<old.processed_count
    or new.processed_count>new.max_claims
    or (old.state<>'OPEN' and new is distinct from old)
    or (new.state='OPEN' and new.completed_at is not null)
    or (new.state<>'OPEN' and new.completed_at is null) then
    raise exception using errcode='55000',message='compare_v2: invalid producer batch mutation';
  end if;
  return new;
end $$;

create or replace function compare_v2.producer_claim_update_guard()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
begin
  if new.producer_claim_id<>old.producer_claim_id
    or new.producer_release_id<>old.producer_release_id
    or new.fixture_id<>old.fixture_id
    or new.generation_cycle_key<>old.generation_cycle_key
    or new.schedule_ledger_id<>old.schedule_ledger_id
    or new.source_revision_set_hash<>old.source_revision_set_hash
    or new.source_ledger_ids is distinct from old.source_ledger_ids
    or new.created_at<>old.created_at
    or new.total_attempts<old.total_attempts
    or new.total_attempts>3
    or (old.state in ('SUCCEEDED','TERMINAL_FAILED') and new is distinct from old)
    or (new.state='SUCCEEDED' and (new.emission_id is null or new.completed_at is null))
    or (new.state='TERMINAL_FAILED' and (new.emission_id is not null or new.completed_at is null)) then
    raise exception using errcode='55000',message='compare_v2: invalid producer claim mutation';
  end if;
  new.updated_at:=clock_timestamp();
  return new;
end $$;

create or replace function compare_v2.producer_claim_attempt_update_guard()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
begin
  if new.claim_attempt_id<>old.claim_attempt_id
    or new.producer_claim_id<>old.producer_claim_id
    or new.batch_id<>old.batch_id
    or new.attempt_number<>old.attempt_number
    or new.forecast_attempt_id<>old.forecast_attempt_id
    or new.started_at<>old.started_at
    or old.state in ('SUCCEEDED','RETRYABLE_FAILED','TERMINAL_FAILED')
    or (old.state='SCORER_SUCCEEDED' and new.state not in ('SUCCEEDED','RETRYABLE_FAILED','TERMINAL_FAILED'))
    or (old.state='RUNNING' and new.state not in ('SCORER_SUCCEEDED','RETRYABLE_FAILED','TERMINAL_FAILED')) then
    raise exception using errcode='55000',message='compare_v2: invalid producer attempt mutation';
  end if;
  return new;
end $$;

create trigger trg_producer_releases_immutable_update before update on compare_v2.producer_releases
for each row execute function compare_v2.producer_release_immutable_guard();
create trigger trg_producer_releases_immutable_delete before delete on compare_v2.producer_releases
for each row execute function compare_v2.producer_release_immutable_guard();
create trigger trg_producer_batches_update_guard before update on compare_v2.producer_batches
for each row execute function compare_v2.producer_batch_update_guard();
create trigger trg_producer_batches_immutable_delete before delete on compare_v2.producer_batches
for each row execute function compare_v2.reject_mutation();
create trigger trg_producer_claims_update_guard before update on compare_v2.producer_claims
for each row execute function compare_v2.producer_claim_update_guard();
create trigger trg_producer_claims_immutable_delete before delete on compare_v2.producer_claims
for each row execute function compare_v2.reject_mutation();
create trigger trg_producer_claim_attempts_update_guard before update on compare_v2.producer_claim_attempts
for each row execute function compare_v2.producer_claim_attempt_update_guard();
create trigger trg_producer_claim_attempts_immutable_delete before delete on compare_v2.producer_claim_attempts
for each row execute function compare_v2.reject_mutation();

alter table compare_v2.producer_releases enable row level security;
alter table compare_v2.producer_batches enable row level security;
alter table compare_v2.producer_claims enable row level security;
alter table compare_v2.producer_claim_attempts enable row level security;
create policy compare_v2_producer_owner_releases on compare_v2.producer_releases
  for select to winai_function_owner using (true);
create policy compare_v2_producer_owner_batches on compare_v2.producer_batches
  for all to winai_function_owner using (true) with check (true);
create policy compare_v2_producer_owner_claims on compare_v2.producer_claims
  for all to winai_function_owner using (true) with check (true);
create policy compare_v2_producer_owner_claim_attempts on compare_v2.producer_claim_attempts
  for all to winai_function_owner using (true) with check (true);

do $$
begin
  if exists (select 1 from pg_roles where rolname in ('compare_v2_producer_runtime','compare_v2_producer_runner_login')) then
    raise exception using errcode='42710',message='compare_v2: producer runtime role already exists';
  end if;
end $$;

create role compare_v2_producer_runtime
  nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls noinherit;
create role compare_v2_producer_runner_login
  login inherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls
  password null connection limit 1;
grant compare_v2_producer_runtime to compare_v2_producer_runner_login;
alter role compare_v2_producer_runner_login set statement_timeout='120s';
alter role compare_v2_producer_runner_login set lock_timeout='5s';
alter role compare_v2_producer_runner_login set idle_in_transaction_session_timeout='30s';
grant usage on schema compare_v2 to compare_v2_producer_runtime;
revoke create on schema public,compare_v2 from compare_v2_producer_runtime,compare_v2_producer_runner_login;

-- The existing dedicated function owner receives only the relations required
-- by these SECURITY DEFINER producer interfaces.
grant select on compare_v2.producer_releases,compare_v2.app_serving_releases,
  compare_v2.availability_ledger,compare_v2.availability_revision_events,
  compare_v2.availability_source_sets,compare_v2.availability_source_set_members
to winai_function_owner;
grant select,insert,update on compare_v2.producer_batches,compare_v2.producer_claims,
  compare_v2.producer_claim_attempts to winai_function_owner;
grant select,insert on compare_v2.forecast_inference_attempts,
  compare_v2.forecast_inference_attempt_source_sets,compare_v2.forecast_emissions,
  compare_v2.forecast_emission_events,compare_v2.forecast_emission_feature_lineage
to winai_function_owner;
grant usage,select on sequence compare_v2.forecast_emission_events_id_seq to winai_function_owner;

set local role winai_function_owner;

create function compare_v2.producer_begin_batch(
  p_producer_release_id text,p_package_manifest_sha256 text
) returns jsonb
language plpgsql volatile security definer set search_path=compare_v2,pg_temp as $$
declare v_release compare_v2.producer_releases%rowtype; v_now timestamptz:=clock_timestamp(); v_batch compare_v2.producer_batches%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_batch:'||coalesce(p_producer_release_id,''),0));
  select * into v_release from compare_v2.producer_releases where producer_release_id=p_producer_release_id;
  if not found or v_release.package_manifest_sha256<>p_package_manifest_sha256 then
    raise exception using errcode='22023',message='compare_v2: producer release identity mismatch';
  end if;
  update compare_v2.producer_batches set state='ABANDONED',completed_at=v_now
  where producer_release_id=p_producer_release_id and state='OPEN' and lease_expires_at<=v_now;
  if exists(select 1 from compare_v2.producer_batches where producer_release_id=p_producer_release_id and state='OPEN') then
    raise exception using errcode='55000',message='compare_v2: producer batch already active';
  end if;
  insert into compare_v2.producer_batches(producer_release_id,cutoff_at,lease_expires_at,max_claims,state)
  values(p_producer_release_id,v_now,v_now+interval '13 minutes',v_release.max_claims_per_batch,'OPEN') returning * into v_batch;
  return jsonb_build_object('batch_id',v_batch.batch_id,'cutoff_at',v_batch.cutoff_at,'max_claims',v_batch.max_claims);
end $$;

create function compare_v2.producer_claim_next(p_batch_id uuid)
returns jsonb
language plpgsql volatile security definer set search_path=compare_v2,public,pg_temp as $$
declare
  v_now timestamptz:=clock_timestamp(); v_batch compare_v2.producer_batches%rowtype;
  v_release compare_v2.producer_releases%rowtype; v_claim compare_v2.producer_claims%rowtype;
  v_schedule compare_v2.availability_ledger%rowtype; v_source_ids bigint[]; v_source_hash text;
  v_cycle text; v_forecast_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_claim_attempt compare_v2.producer_claim_attempts%rowtype; v_artifact jsonb;
begin
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_claim_global',0));
  select * into v_batch from compare_v2.producer_batches where batch_id=p_batch_id for update;
  if not found or v_batch.state<>'OPEN' or v_batch.lease_expires_at<=v_now then
    raise exception using errcode='55000',message='compare_v2: producer batch is not active';
  end if;
  if v_batch.processed_count>=v_batch.max_claims then return null; end if;
  select * into strict v_release from compare_v2.producer_releases where producer_release_id=v_batch.producer_release_id;

  -- Recover only an expired worker lease. The consumed execution remains in
  -- the retry count and a fourth attempt is structurally impossible.
  for v_claim in select * from compare_v2.producer_claims
    where producer_release_id=v_batch.producer_release_id and state='RUNNING'
      and lease_expires_at<=v_now for update
  loop
    update compare_v2.producer_claim_attempts
      set state=case when attempt_number<3 then 'RETRYABLE_FAILED' else 'TERMINAL_FAILED' end,
          failure_classification='TRANSIENT_WORKER_LOST',finished_at=v_now
      where claim_attempt_id=v_claim.current_claim_attempt_id and state in ('RUNNING','SCORER_SUCCEEDED');
    update compare_v2.producer_claims
      set state=case when total_attempts<3 then 'RETRYABLE_FAILED' else 'TERMINAL_FAILED' end,
          lease_expires_at=null,completed_at=case when total_attempts>=3 then v_now else null end
      where producer_claim_id=v_claim.producer_claim_id;
  end loop;

  select * into v_claim from compare_v2.producer_claims c
  where c.producer_release_id=v_batch.producer_release_id
    and c.state='RETRYABLE_FAILED' and c.total_attempts<3
    and exists(select 1 from compare_v2.availability_ledger l where l.id=c.schedule_ledger_id and l.event_time>v_now)
  order by c.updated_at,c.created_at,c.producer_claim_id for update skip locked limit 1;

  if not found then
    for v_schedule in
      with latest_schedule as (
        select distinct on (l.source_entity_key) l.*
        from compare_v2.availability_ledger l
        where l.source_type='fixture_schedule' and l.first_available_at<=v_batch.cutoff_at
          and compare_v2.availability_revision_is_certified(l.id,v_batch.cutoff_at)
        order by l.source_entity_key,l.first_available_at desc,l.id desc
      ) select * from latest_schedule l
      where l.event_time>v_batch.cutoff_at and l.event_time<=v_batch.cutoff_at+v_release.lookahead
        and coalesce(l.payload->>'fixture_id','')~'^[0-9]+$'
        and coalesce(l.payload->>'league_id','')~'^[0-9]+$'
        and (l.payload->>'league_id')::integer not in (27,390,486,609)
        and coalesce(l.payload->>'season_id','')~'^[0-9]+$'
        and coalesce(l.payload->>'home_team_id','')~'^[0-9]+$'
        and coalesce(l.payload->>'away_team_id','')~'^[0-9]+$'
        and l.payload?'kickoff_at'
      order by l.event_time,(l.payload->>'fixture_id')::integer,l.id
    loop
      with latest_result as (
        select distinct on (l.source_entity_key) l.* from compare_v2.availability_ledger l
        where l.source_type='fixture_result' and l.first_available_at<=v_batch.cutoff_at
          and l.event_time<v_schedule.event_time
          and compare_v2.availability_revision_is_certified(l.id,v_batch.cutoff_at)
        order by l.source_entity_key,l.first_available_at desc,l.id desc
      ), latest_statistics as (
        select distinct on (l.source_entity_key) l.* from compare_v2.availability_ledger l
        where l.source_type='fixture_statistics_ft' and l.first_available_at<=v_batch.cutoff_at
          and l.event_time<v_schedule.event_time
          and compare_v2.availability_revision_is_certified(l.id,v_batch.cutoff_at)
        order by l.source_entity_key,l.first_available_at desc,l.id desc
      ), paired as (
        select r.id from latest_result r join latest_statistics s using(source_entity_key)
          where r.payload?&array['ht_home','ht_away','ft_90_home','ft_90_away']
        union all
        select s.id from latest_result r join latest_statistics s using(source_entity_key)
          where r.payload?&array['ht_home','ht_away','ft_90_home','ft_90_away']
      ) select array[v_schedule.id]||coalesce(array_agg(id order by id),'{}'::bigint[]) into v_source_ids from paired;
      if cardinality(v_source_ids)<=1 then continue; end if;
      v_source_hash:=compare_v2.register_availability_source_set(v_source_ids);
      v_artifact:=jsonb_build_object(
        'bridge_sha256',v_release.bridge_provenance_hash,
        'deployment_manifest_sha256',v_release.deployment_manifest_hash,
        'deployment_manifest_internal_hash',v_release.deployment_manifest_internal_hash,
        'selector_registry_sha256',v_release.selector_registry_hash,
        'source_dependency_manifest_sha256',v_release.source_dependency_manifest_hash,
        'universe_version',v_release.universe_version
      );
      v_cycle:=compare_v2.canonical_jsonb_sha256(jsonb_build_object(
        'fixture_id',(v_schedule.payload->>'fixture_id')::integer,
        'schedule_ledger_id',v_schedule.id,'source_set_hash',v_source_hash,
        'artifact',v_artifact,'serving_release_key',v_release.app_release_key
      ));
      if not exists(select 1 from compare_v2.producer_claims c
                    where c.fixture_id=(v_schedule.payload->>'fixture_id')::integer
                      and c.producer_release_id=v_release.producer_release_id
                      and c.generation_cycle_key=v_cycle) then
        insert into compare_v2.producer_claims(
          producer_release_id,fixture_id,generation_cycle_key,schedule_ledger_id,
          source_revision_set_hash,source_ledger_ids,state
        ) values (
          v_release.producer_release_id,(v_schedule.payload->>'fixture_id')::integer,v_cycle,
          v_schedule.id,v_source_hash,v_source_ids,'CLAIMED'
        ) returning * into v_claim;
        exit;
      end if;
    end loop;
    if v_claim.producer_claim_id is null then return null; end if;
  else
    select * into strict v_schedule from compare_v2.availability_ledger where id=v_claim.schedule_ledger_id;
  end if;

  insert into compare_v2.forecast_inference_attempts(
    fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,deployment_manifest_hash,
    contract_registry_hash,universe_version,availability_status,reason_codes,
    bridge_provenance_hash,deployment_manifest_internal_hash,selector_registry_hash,
    source_dependency_manifest_hash,requested_source_revision_set_hash
  ) values (
    v_claim.fixture_id,v_batch.cutoff_at,v_claim.schedule_ledger_id,v_release.deployment_manifest_hash,
    v_release.selector_registry_hash,v_release.universe_version,'AVAILABILITY_CERTIFIED','[]'::jsonb,
    v_release.bridge_provenance_hash,v_release.deployment_manifest_internal_hash,v_release.selector_registry_hash,
    v_release.source_dependency_manifest_hash,v_claim.source_revision_set_hash
  ) returning * into v_forecast_attempt;

  insert into compare_v2.producer_claim_attempts(
    producer_claim_id,batch_id,attempt_number,forecast_attempt_id,state
  ) values (
    v_claim.producer_claim_id,v_batch.batch_id,v_claim.total_attempts+1,v_forecast_attempt.attempt_id,'RUNNING'
  ) returning * into v_claim_attempt;
  update compare_v2.producer_claims set state='RUNNING',total_attempts=total_attempts+1,
    current_claim_attempt_id=v_claim_attempt.claim_attempt_id,lease_expires_at=v_now+interval '5 minutes'
  where producer_claim_id=v_claim.producer_claim_id;
  update compare_v2.producer_batches set processed_count=processed_count+1 where batch_id=v_batch.batch_id;

  return jsonb_build_object(
    'producer_claim_id',v_claim.producer_claim_id,'claim_attempt_id',v_claim_attempt.claim_attempt_id,
    'forecast_attempt_id',v_forecast_attempt.attempt_id,'attempt_number',v_claim_attempt.attempt_number,
    'fixture_id',v_claim.fixture_id,'schedule_ledger_id',v_claim.schedule_ledger_id,
    'source_ledger_ids',to_jsonb(v_claim.source_ledger_ids),'generation_cycle_key',v_claim.generation_cycle_key
  );
end $$;

create function compare_v2.producer_read_attempt(p_claim_attempt_id uuid)
returns jsonb language sql stable security definer set search_path=compare_v2,pg_temp as $$
  select jsonb_build_object(
    'attempt_id',a.attempt_id,'fixture_id',a.fixture_id,'availability_cutoff_at',a.availability_cutoff_at,
    'frozen_schedule_ledger_id',a.frozen_schedule_ledger_id,'availability_status',a.availability_status,
    'reason_codes',a.reason_codes,'bridge_provenance_hash',a.bridge_provenance_hash,
    'deployment_manifest_hash',a.deployment_manifest_hash,
    'deployment_manifest_internal_hash',a.deployment_manifest_internal_hash,
    'selector_registry_hash',a.selector_registry_hash,
    'source_dependency_manifest_hash',a.source_dependency_manifest_hash,
    'source_revision_set_hash',c.source_revision_set_hash,
    'feature_snapshot_id',s.feature_snapshot_id
  ) from compare_v2.producer_claim_attempts pa
  join compare_v2.producer_claims c using(producer_claim_id)
  join compare_v2.forecast_inference_attempts a on a.attempt_id=pa.forecast_attempt_id
  left join compare_v2.forecast_inference_attempt_source_sets s on s.attempt_id=a.attempt_id
  where pa.claim_attempt_id=p_claim_attempt_id
$$;

create function compare_v2.producer_read_frozen_source_rows(p_claim_attempt_id uuid)
returns table(ledger_id bigint,source_type text,source_entity_key text,source_revision_id text,
  payload_hash text,event_time timestamptz,event_time_basis text,first_available_at timestamptz,
  payload jsonb,ingestion_mode text)
language sql stable security definer set search_path=compare_v2,pg_temp as $$
  select l.id,l.source_type,l.source_entity_key,l.source_revision_id,l.payload_hash,
    l.event_time,l.event_time_basis,l.first_available_at,l.payload,l.ingestion_mode
  from compare_v2.producer_claim_attempts pa
  join compare_v2.producer_claims c using(producer_claim_id)
  join compare_v2.availability_source_set_members m on m.source_revision_set_hash=c.source_revision_set_hash
  join compare_v2.availability_ledger l on l.id=m.ledger_id
  where pa.claim_attempt_id=p_claim_attempt_id
  order by l.source_type,l.source_entity_key,l.first_available_at,l.id
$$;

create function compare_v2.producer_bind_feature_snapshot(p_claim_attempt_id uuid,p_feature_snapshot_id text)
returns void language plpgsql volatile security definer set search_path=compare_v2,pg_temp as $$
declare v_pa compare_v2.producer_claim_attempts%rowtype; v_claim compare_v2.producer_claims%rowtype;
begin
  if coalesce(p_feature_snapshot_id,'')!~'^[0-9a-f]{64}$' then
    raise exception using errcode='22023',message='compare_v2: producer feature snapshot id is invalid';
  end if;
  select * into v_pa from compare_v2.producer_claim_attempts where claim_attempt_id=p_claim_attempt_id for update;
  select * into v_claim from compare_v2.producer_claims where producer_claim_id=v_pa.producer_claim_id for update;
  if not found or v_pa.state<>'RUNNING' or v_claim.state<>'RUNNING'
    or v_claim.current_claim_attempt_id<>v_pa.claim_attempt_id then
    raise exception using errcode='55000',message='compare_v2: producer attempt is not active';
  end if;
  insert into compare_v2.forecast_inference_attempt_source_sets(attempt_id,source_revision_set_hash,feature_snapshot_id)
  values(v_pa.forecast_attempt_id,v_claim.source_revision_set_hash,p_feature_snapshot_id);
end $$;

create function compare_v2.producer_record_scorer_success(p_claim_attempt_id uuid)
returns void language plpgsql volatile security definer set search_path=compare_v2,pg_temp as $$
begin
  update compare_v2.producer_claim_attempts set state='SCORER_SUCCEEDED'
  where claim_attempt_id=p_claim_attempt_id and state='RUNNING';
  if not found then raise exception using errcode='55000',message='compare_v2: producer scorer success transition rejected'; end if;
end $$;

create function compare_v2.producer_persist_emission(
  p_claim_attempt_id uuid,p_selector_outputs jsonb,p_selector_status_summary jsonb,
  p_availability_notes jsonb,p_provenance_root_hash text
) returns uuid
language plpgsql volatile security definer set search_path=compare_v2,public,pg_temp as $$
declare v_pa compare_v2.producer_claim_attempts%rowtype; v_claim compare_v2.producer_claims%rowtype;
  v_attempt compare_v2.forecast_inference_attempts%rowtype; v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
  v_release compare_v2.producer_releases%rowtype; v_emission uuid; v_kickoff timestamptz;
  v_ready integer; v_unique integer; v_markets jsonb;
begin
  if jsonb_typeof(p_selector_outputs)<>'object' or jsonb_typeof(p_selector_outputs->'selectors')<>'array'
    or jsonb_array_length(p_selector_outputs->'selectors')<>59
    or jsonb_typeof(p_selector_status_summary)<>'object' or jsonb_typeof(p_availability_notes)<>'array'
    or coalesce(p_provenance_root_hash,'')!~'^[0-9a-f]{64}$' then
    raise exception using errcode='22023',message='compare_v2: producer emission payload is invalid';
  end if;
  select count(distinct selector->>'selector_id') into v_unique from jsonb_array_elements(p_selector_outputs->'selectors') selector;
  select count(*) into v_ready from jsonb_array_elements(p_selector_outputs->'selectors') selector
  where selector->>'selector_id' in ('btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo')
    and selector->>'computation_status'='COMPUTED' and selector->>'product_status'='READY';
  if v_unique<>59 or v_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: producer output is not a complete app-servable emission';
  end if;
  select * into v_pa from compare_v2.producer_claim_attempts where claim_attempt_id=p_claim_attempt_id for update;
  select * into v_claim from compare_v2.producer_claims where producer_claim_id=v_pa.producer_claim_id for update;
  if not found or v_pa.state<>'SCORER_SUCCEEDED' or v_claim.state<>'RUNNING'
    or v_claim.current_claim_attempt_id<>v_pa.claim_attempt_id then
    raise exception using errcode='55000',message='compare_v2: producer emission attempt is not authorized';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_fixture:'||v_claim.fixture_id::text,0));
  select * into strict v_attempt from compare_v2.forecast_inference_attempts where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_source from compare_v2.forecast_inference_attempt_source_sets where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_release from compare_v2.producer_releases where producer_release_id=v_claim.producer_release_id;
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
  join lateral (
    select ev.event_type from compare_v2.forecast_emission_events ev
    where ev.emission_id=e.emission_id order by ev.recorded_at desc,ev.id desc limit 1
  ) lifecycle on lifecycle.event_type='created'
  where e.emission_id<>v_emission and e.fixture_id=v_claim.fixture_id
    and e.deployment_manifest_hash=v_release.deployment_manifest_hash
    and e.deployment_manifest_internal_hash=v_release.deployment_manifest_internal_hash
    and e.selector_registry_hash=v_release.selector_registry_hash
    and e.source_dependency_manifest_hash=v_release.source_dependency_manifest_hash
    and e.universe_version=v_release.universe_version;

  -- Validate the exact production serving projection before this transaction
  -- can become visible. Any malformed/partial frozen output rolls back the new
  -- emission and every supersession event together.
  select markets into v_markets
  from public.get_compare_v2_fixture_payload(v_claim.fixture_id)
  where emission_id=v_emission and readiness='READY';
  if not found
    or not (v_markets ?& array['btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo'])
    or jsonb_path_exists(v_markets,'$.** ? (@ == null)')
    or jsonb_array_length(v_markets->'uo_match'->'lines')<>5
    or jsonb_array_length(v_markets->'uo_team'->'lines')<>10
    or jsonb_array_length(v_markets->'multigol_match'->'ranges')<>14
    or jsonb_array_length(v_markets->'multigol_team'->'ranges')<>28
    or jsonb_array_length(v_markets->'c22_2t_1x2_uo'->'outcomes')<>18 then
    raise exception using errcode='22023',message='compare_v2: producer emission fails the app serving contract';
  end if;

  update compare_v2.producer_claim_attempts set state='SUCCEEDED',finished_at=clock_timestamp()
    where claim_attempt_id=p_claim_attempt_id;
  update compare_v2.producer_claims set state='SUCCEEDED',emission_id=v_emission,
    lease_expires_at=null,completed_at=clock_timestamp() where producer_claim_id=v_claim.producer_claim_id;
  return v_emission;
end $$;

create function compare_v2.producer_finalize_failure(
  p_claim_attempt_id uuid,p_classification text,p_retryable boolean
) returns text
language plpgsql volatile security definer set search_path=compare_v2,pg_temp as $$
declare v_pa compare_v2.producer_claim_attempts%rowtype; v_claim compare_v2.producer_claims%rowtype;
  v_final boolean; v_state text;
begin
  if coalesce(p_classification,'')!~'^[A-Z][A-Z0-9_]{2,63}$' then
    raise exception using errcode='22023',message='compare_v2: producer failure classification is invalid';
  end if;
  if p_retryable and p_classification not in ('TRANSIENT_DATABASE','TRANSIENT_TIMEOUT','TRANSIENT_WORKER_LOST') then
    raise exception using errcode='22023',message='compare_v2: failure class is not retryable';
  end if;
  select * into v_pa from compare_v2.producer_claim_attempts where claim_attempt_id=p_claim_attempt_id for update;
  select * into v_claim from compare_v2.producer_claims where producer_claim_id=v_pa.producer_claim_id for update;
  if not found or v_pa.state not in ('RUNNING','SCORER_SUCCEEDED') or v_claim.state<>'RUNNING'
    or v_claim.current_claim_attempt_id<>v_pa.claim_attempt_id then
    raise exception using errcode='55000',message='compare_v2: producer failure finalization rejected';
  end if;
  v_final:=not p_retryable or v_pa.attempt_number>=3;
  v_state:=case when v_final then 'TERMINAL_FAILED' else 'RETRYABLE_FAILED' end;
  update compare_v2.producer_claim_attempts set state=v_state,failure_classification=p_classification,finished_at=clock_timestamp()
    where claim_attempt_id=p_claim_attempt_id;
  update compare_v2.producer_claims set state=v_state,lease_expires_at=null,
    completed_at=case when v_final then clock_timestamp() else null end
    where producer_claim_id=v_claim.producer_claim_id;
  return v_state;
end $$;

create function compare_v2.producer_close_batch(p_batch_id uuid,p_status text)
returns void language plpgsql volatile security definer set search_path=compare_v2,pg_temp as $$
begin
  if p_status not in ('COMPLETED','FAILED_RETRYABLE','FAILED_TERMINAL') then
    raise exception using errcode='22023',message='compare_v2: producer batch terminal status is invalid';
  end if;
  update compare_v2.producer_batches set state=p_status,completed_at=clock_timestamp()
  where batch_id=p_batch_id and state='OPEN';
  if not found then raise exception using errcode='55000',message='compare_v2: producer batch close rejected'; end if;
end $$;

revoke all on function compare_v2.producer_begin_batch(text,text),compare_v2.producer_claim_next(uuid),
  compare_v2.producer_read_attempt(uuid),compare_v2.producer_read_frozen_source_rows(uuid),
  compare_v2.producer_bind_feature_snapshot(uuid,text),compare_v2.producer_record_scorer_success(uuid),
  compare_v2.producer_persist_emission(uuid,jsonb,jsonb,jsonb,text),
  compare_v2.producer_finalize_failure(uuid,text,boolean),compare_v2.producer_close_batch(uuid,text)
from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
revoke all on function compare_v2.producer_release_immutable_guard(),
  compare_v2.producer_batch_update_guard(),compare_v2.producer_claim_update_guard(),
  compare_v2.producer_claim_attempt_update_guard()
from public,anon,authenticated,service_role,compare_v2_producer_runtime,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_begin_batch(text,text),compare_v2.producer_claim_next(uuid),
  compare_v2.producer_read_attempt(uuid),compare_v2.producer_read_frozen_source_rows(uuid),
  compare_v2.producer_bind_feature_snapshot(uuid,text),compare_v2.producer_record_scorer_success(uuid),
  compare_v2.producer_persist_emission(uuid,jsonb,jsonb,jsonb,text),
  compare_v2.producer_finalize_failure(uuid,text,boolean),compare_v2.producer_close_batch(uuid,text)
to compare_v2_producer_runtime;

reset role;

revoke all on table compare_v2.producer_releases,compare_v2.producer_batches,
  compare_v2.producer_claims,compare_v2.producer_claim_attempts
from public,anon,authenticated,service_role,compare_v2_producer_runtime,compare_v2_producer_runner_login;
revoke all on table compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets,
  compare_v2.forecast_emissions,compare_v2.forecast_emission_events,
  compare_v2.forecast_emission_feature_lineage,compare_v2.app_serving_releases
from compare_v2_producer_runtime,compare_v2_producer_runner_login;

comment on role compare_v2_producer_runtime is
  'Compare V2 normal producer capability: finite batch RPCs only; NOLOGIN, NOBYPASSRLS.';
comment on role compare_v2_producer_runner_login is
  'Passwordless Compare V2 normal producer login. Password provisioning is an external audited action.';

commit;
