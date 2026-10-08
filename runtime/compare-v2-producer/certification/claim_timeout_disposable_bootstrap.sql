drop schema if exists compare_v2 cascade;
create schema compare_v2;
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_roles where rolname='winai_function_owner') then
    create role winai_function_owner nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname='compare_v2_producer_runtime') then
    create role compare_v2_producer_runtime nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname='compare_v2_producer_runner_login') then
    create role compare_v2_producer_runner_login login inherit password null;
  end if;
  if not pg_has_role('compare_v2_producer_runner_login','compare_v2_producer_runtime','member') then
    grant compare_v2_producer_runtime to compare_v2_producer_runner_login;
  end if;
end $$;

grant usage,create on schema compare_v2 to winai_function_owner;
grant usage on schema compare_v2 to compare_v2_producer_runtime;
grant usage on schema extensions to winai_function_owner;
revoke create on schema compare_v2 from public,compare_v2_producer_runtime,compare_v2_producer_runner_login;

create table compare_v2.availability_ledger (
  id bigint generated always as identity primary key,
  source_type text not null,
  source_relation text not null,
  source_entity_key text not null,
  source_revision_id text not null,
  source_quality_state text not null,
  availability_certification_basis text not null,
  temporal_kind text not null,
  event_time timestamptz not null,
  first_available_at timestamptz not null,
  valid_from timestamptz not null,
  payload jsonb not null,
  payload_hash text not null,
  ingestion_mode text not null default 'LIVE',
  event_time_basis text not null default 'observed',
  created_at timestamptz not null default clock_timestamp(),
  unique(source_type,source_entity_key,source_revision_id)
);
create index availability_ledger_as_of_idx
  on compare_v2.availability_ledger(source_type,source_entity_key,first_available_at desc,id desc);

create table compare_v2.availability_revision_events (
  id bigint generated always as identity primary key,
  ledger_id bigint not null references compare_v2.availability_ledger(id) on delete restrict,
  event_type text not null,
  event_at timestamptz not null default clock_timestamp(),
  recorded_at timestamptz not null default clock_timestamp(),
  payload_hash text not null,
  reason text,
  created_at timestamptz not null default clock_timestamp(),
  unique(ledger_id,event_type)
);
create index availability_revision_events_latest_idx
  on compare_v2.availability_revision_events(ledger_id,event_at desc,id desc);

create table compare_v2.availability_source_sets (
  source_revision_set_hash text primary key,
  source_count integer not null,
  canonical_members jsonb not null,
  created_at timestamptz not null default clock_timestamp()
);
create table compare_v2.availability_source_set_members (
  source_revision_set_hash text not null references compare_v2.availability_source_sets(source_revision_set_hash),
  ledger_id bigint not null references compare_v2.availability_ledger(id),
  primary key(source_revision_set_hash,ledger_id)
);
create index availability_source_set_members_ledger_idx
  on compare_v2.availability_source_set_members(ledger_id);

create table compare_v2.producer_releases (
  producer_release_id text primary key,
  app_release_key text not null,
  package_manifest_sha256 text not null,
  deployment_manifest_hash text not null,
  deployment_manifest_internal_hash text not null,
  selector_registry_hash text not null,
  source_dependency_manifest_hash text not null,
  bridge_provenance_hash text not null,
  universe_version text not null,
  lookahead interval not null,
  max_attempts_per_cycle integer not null,
  max_claims_per_batch integer not null,
  created_at timestamptz not null default clock_timestamp()
);
create table compare_v2.producer_batches (
  batch_id uuid primary key default extensions.gen_random_uuid(),
  producer_release_id text not null references compare_v2.producer_releases(producer_release_id),
  cutoff_at timestamptz not null,
  lease_expires_at timestamptz not null,
  max_claims integer not null,
  processed_count integer not null default 0,
  state text not null,
  created_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz
);
create unique index producer_batches_one_open_release_idx
  on compare_v2.producer_batches(producer_release_id) where state='OPEN';

create table compare_v2.forecast_inference_attempts (
  attempt_id uuid primary key default extensions.gen_random_uuid(),
  fixture_id integer not null,
  availability_cutoff_at timestamptz not null,
  frozen_schedule_ledger_id bigint,
  deployment_manifest_hash text not null,
  contract_registry_hash text not null,
  universe_version text not null,
  availability_status text not null,
  reason_codes jsonb not null,
  bridge_provenance_hash text,
  deployment_manifest_internal_hash text,
  selector_registry_hash text,
  source_dependency_manifest_hash text,
  requested_source_revision_set_hash text,
  created_at timestamptz not null default clock_timestamp()
);

create table compare_v2.producer_claims (
  producer_claim_id uuid primary key default extensions.gen_random_uuid(),
  producer_release_id text not null references compare_v2.producer_releases(producer_release_id),
  fixture_id integer not null,
  generation_cycle_key text not null,
  schedule_ledger_id bigint not null references compare_v2.availability_ledger(id),
  source_revision_set_hash text not null references compare_v2.availability_source_sets(source_revision_set_hash),
  source_ledger_ids bigint[] not null,
  state text not null,
  total_attempts integer not null default 0,
  current_claim_attempt_id uuid,
  emission_id uuid,
  lease_expires_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  unique(fixture_id,producer_release_id,generation_cycle_key)
);
create index producer_claims_retry_idx
  on compare_v2.producer_claims(producer_release_id,state,updated_at)
  where state='RETRYABLE_FAILED';
create index producer_claims_fixture_idx
  on compare_v2.producer_claims(fixture_id,producer_release_id,created_at desc);

create table compare_v2.producer_claim_attempts (
  claim_attempt_id uuid primary key default extensions.gen_random_uuid(),
  producer_claim_id uuid not null references compare_v2.producer_claims(producer_claim_id),
  batch_id uuid not null references compare_v2.producer_batches(batch_id),
  attempt_number integer not null,
  forecast_attempt_id uuid not null unique references compare_v2.forecast_inference_attempts(attempt_id),
  state text not null,
  failure_classification text,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  unique(producer_claim_id,attempt_number)
);

create or replace function compare_v2.canonical_jsonb_sha256(p_value jsonb)
returns text language sql immutable strict
set search_path=pg_catalog,extensions,pg_temp as $$
  select encode(extensions.digest(convert_to(p_value::text,'UTF8'),'sha256'),'hex')
$$;

create or replace function compare_v2.availability_revision_is_certified(
  p_ledger_id bigint,p_as_of timestamptz
) returns boolean language sql stable set search_path=compare_v2,pg_temp as $$
  select ledger.source_quality_state='certified'
     and ledger.availability_certification_basis='live_system_observation'
     and event.event_type='certified'
  from compare_v2.availability_ledger ledger
  join lateral (
    select event_type
    from compare_v2.availability_revision_events
    where ledger_id=ledger.id and event_at<=p_as_of
    order by event_at desc,id desc limit 1
  ) event on true
  where ledger.id=p_ledger_id
$$;

create or replace function compare_v2.register_availability_source_set(p_ledger_ids bigint[])
returns text language plpgsql set search_path=compare_v2,pg_temp as $$
declare v_members jsonb; v_hash text; v_count integer;
begin
  select jsonb_agg(jsonb_build_object(
      'ledger_id',l.id,'source_type',l.source_type,'source_entity_key',l.source_entity_key,
      'source_revision_id',l.source_revision_id,'payload_hash',l.payload_hash,
      'event_time',l.event_time,'first_available_at',l.first_available_at
    ) order by l.id),count(*)
  into v_members,v_count
  from compare_v2.availability_ledger l where l.id=any(p_ledger_ids);
  if v_count<>cardinality(array(select distinct unnest(p_ledger_ids))) then
    raise exception 'unknown source revision';
  end if;
  v_hash:=compare_v2.canonical_jsonb_sha256(v_members);
  insert into compare_v2.availability_source_sets values(v_hash,v_count,v_members,clock_timestamp())
    on conflict do nothing;
  insert into compare_v2.availability_source_set_members
    select v_hash,id from unnest(p_ledger_ids) id on conflict do nothing;
  return v_hash;
end $$;

create or replace function compare_v2.producer_claim_next(p_batch_id uuid)
returns jsonb language plpgsql volatile security definer
set search_path=compare_v2,public,pg_temp as $$
begin
  return null;
end $$;

alter function compare_v2.producer_claim_next(uuid) owner to winai_function_owner;
grant select,insert,update on all tables in schema compare_v2 to winai_function_owner;
grant usage,select on all sequences in schema compare_v2 to winai_function_owner;
grant execute on function compare_v2.canonical_jsonb_sha256(jsonb),
  compare_v2.register_availability_source_set(bigint[]) to winai_function_owner;
revoke all on function compare_v2.producer_claim_next(uuid)
  from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_claim_next(uuid)
  to compare_v2_producer_runtime;
revoke all on all tables in schema compare_v2
  from public,anon,authenticated,service_role,compare_v2_producer_runtime,compare_v2_producer_runner_login;

create table compare_v2.certification_parameters (
  cutoff_at timestamptz not null
);
insert into compare_v2.certification_parameters values(clock_timestamp());

insert into compare_v2.producer_releases(
  producer_release_id,app_release_key,package_manifest_sha256,
  deployment_manifest_hash,deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,bridge_provenance_hash,universe_version,
  lookahead,max_attempts_per_cycle,max_claims_per_batch
)
select release_id,app_key,repeat(hash_digit,64),repeat('b',64),repeat('c',64),
       repeat('d',64),repeat('e',64),repeat('f',64),'certified_universe',
       interval '7 days',3,20
from (values
  ('compare_v2_producer_1_1_1','compare_v2_app_v2','1'),
  ('compare_v2_producer_1_2_0','compare_v2_app_v3','2')
) v(release_id,app_key,hash_digit);

with parameters as (select cutoff_at from compare_v2.certification_parameters),
rows as (
  select gs,
         700000+gs as fixture_id,
         'fixture:'||(700000+gs)::text as entity_key,
         parameters.cutoff_at
  from generate_series(1,2600) gs cross join parameters
), inserted as (
  insert into compare_v2.availability_ledger(
    source_type,source_relation,source_entity_key,source_revision_id,
    source_quality_state,availability_certification_basis,temporal_kind,
    event_time,first_available_at,valid_from,payload,payload_hash
  )
  select source_type,'public.fixtures',entity_key,source_type||'-v1',
         'certified','live_system_observation','observed_event',
         cutoff_at-interval '30 days'+(gs||' seconds')::interval,
         cutoff_at-interval '20 days',cutoff_at-interval '20 days',
         case when source_type='fixture_result' then jsonb_build_object(
           'fixture_id',fixture_id,'ht_home',1,'ht_away',0,'ft_90_home',2,'ft_90_away',1
         ) else jsonb_build_object('fixture_id',fixture_id,'statistics',jsonb_build_object('fouls_home',11,'fouls_away',12)) end,
         md5(source_type||entity_key)
  from rows cross join (values('fixture_result'),('fixture_statistics_ft')) s(source_type)
  returning id,payload_hash
)
insert into compare_v2.availability_revision_events(ledger_id,event_type,event_at,payload_hash)
select id,event_type,p.cutoff_at-offset_interval,payload_hash
from inserted cross join compare_v2.certification_parameters p
cross join (values('submitted',interval '22 days'),('certified',interval '21 days')) e(event_type,offset_interval);

with parameters as (select cutoff_at from compare_v2.certification_parameters), rows as (
  select gs,800000+gs as fixture_id,cutoff_at
  from generate_series(1,310) gs cross join parameters
), inserted as (
  insert into compare_v2.availability_ledger(
    source_type,source_relation,source_entity_key,source_revision_id,
    source_quality_state,availability_certification_basis,temporal_kind,
    event_time,first_available_at,valid_from,payload,payload_hash
  )
  select 'fixture_schedule','public.fixtures','fixture:'||fixture_id,'schedule-v1',
         'certified','live_system_observation','future_knowledge',
         cutoff_at+interval '1 day'+(gs||' seconds')::interval,
         cutoff_at-interval '1 hour',cutoff_at-interval '1 hour',
         jsonb_build_object(
           'fixture_id',fixture_id,'league_id',100,'season_id',2026,
           'home_team_id',900000+gs*2,'away_team_id',900001+gs*2,
           'kickoff_at',cutoff_at+interval '1 day'+(gs||' seconds')::interval
         ),md5('schedule'||fixture_id)
  from rows returning id,payload_hash
)
insert into compare_v2.availability_revision_events(ledger_id,event_type,event_at,payload_hash)
select id,event_type,p.cutoff_at-offset_interval,payload_hash
from inserted cross join compare_v2.certification_parameters p
cross join (values('submitted',interval '2 hours'),('certified',interval '1 hour')) e(event_type,offset_interval);

-- Latest revocation before the cutoff must exclude this result revision.
insert into compare_v2.availability_revision_events(ledger_id,event_type,event_at,payload_hash)
select l.id,'revoked',p.cutoff_at-interval '30 minutes',l.payload_hash
from compare_v2.availability_ledger l cross join compare_v2.certification_parameters p
where l.source_type='fixture_result' and l.source_entity_key='fixture:700001';

-- A revocation after the cutoff is invisible to the PIT claim snapshot.
insert into compare_v2.availability_revision_events(ledger_id,event_type,event_at,payload_hash)
select l.id,'revoked',p.cutoff_at+interval '30 minutes',l.payload_hash
from compare_v2.availability_ledger l cross join compare_v2.certification_parameters p
where l.source_type='fixture_result' and l.source_entity_key='fixture:700002';

-- Match the total production ledger/event cardinality seen during diagnosis;
-- these unrelated revisions prove the set-based snapshot remains bounded by
-- one scan even when the ledger contains other source families.
with parameters as (select cutoff_at from compare_v2.certification_parameters),
inserted as (
  insert into compare_v2.availability_ledger(
    source_type,source_relation,source_entity_key,source_revision_id,
    source_quality_state,availability_certification_basis,temporal_kind,
    event_time,first_available_at,valid_from,payload,payload_hash
  )
  select 'unrelated_source','public.unrelated','unrelated:'||gs,'unrelated-v1',
         'certified','live_system_observation','observed_event',
         p.cutoff_at-interval '60 days',p.cutoff_at-interval '50 days',
         p.cutoff_at-interval '50 days',jsonb_build_object('id',gs),md5('unrelated'||gs)
  from generate_series(1,11190) gs cross join parameters p
  returning id,payload_hash
)
insert into compare_v2.availability_revision_events(ledger_id,event_type,event_at,payload_hash)
select id,event_type,p.cutoff_at-offset_interval,payload_hash
from inserted cross join compare_v2.certification_parameters p
cross join (values('submitted',interval '52 days'),('certified',interval '51 days')) e(event_type,offset_interval);

analyze compare_v2.availability_ledger;
analyze compare_v2.availability_revision_events;
