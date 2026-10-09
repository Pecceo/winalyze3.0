begin;

-- Phase 7.9C: durable bounded-shadow orchestration state.  This is deliberately
-- separate from the append-only shadow control event stream: one control event
-- authorizes a session, while this model owns the bounded run, immutable config,
-- fixture slots and restart-safe claim lifecycle.
set local lock_timeout = '5s';
set local statement_timeout = '120s';
-- FK creation requires REFERENCES on the referenced key.  This migration-time
-- capability is deliberately column-scoped and revoked before commit; runtime
-- and function-owner privileges remain unchanged.
set local role postgres;
grant references (id) on table compare_v2.availability_ledger to winai_function_owner;
set local role winai_function_owner;

create table compare_v2.bounded_shadow_runs (
  bounded_run_id uuid primary key default gen_random_uuid(),
  config_version text not null check (config_version = 'bounded-prospective-shadow-v1'),
  config_json jsonb not null,
  config_hash text not null check (config_hash ~ '^[0-9a-f]{64}$'),
  state text not null check (state in ('PREPARED','ARMED_BUT_OFF','RUNNING','STOPPED','SELECTION_COMPLETE','SETTLEMENT_PENDING','COMPLETE')),
  created_at timestamptz not null default clock_timestamp(),
  activated_at timestamptz,
  selection_deadline timestamptz,
  activation_control_event_id bigint references compare_v2.shadow_control_events(id) on delete restrict,
  max_distinct_fixtures integer not null check (max_distinct_fixtures = 20),
  selection_window_days integer not null check (selection_window_days = 7),
  concurrency_limit integer not null check (concurrency_limit = 1),
  stopped_at timestamptz,
  completed_at timestamptz,
  terminal_reason text,
  unique (activation_control_event_id)
);

create table compare_v2.bounded_shadow_run_fixtures (
  bounded_run_fixture_id uuid primary key default gen_random_uuid(),
  bounded_run_id uuid not null references compare_v2.bounded_shadow_runs(bounded_run_id) on delete restrict,
  fixture_id integer not null,
  slot_number integer not null check (slot_number between 1 and 20),
  schedule_ledger_id bigint not null references compare_v2.availability_ledger(id) on delete restrict,
  candidate_source_ledger_ids bigint[] not null check (cardinality(candidate_source_ledger_ids) > 0),
  claimed_at timestamptz not null default clock_timestamp(),
  claim_status text not null check (claim_status in ('CLAIMED','ATTEMPT_STARTED','EMITTED','FAILED','NEEDS_RECONCILIATION')),
  attempt_id uuid unique references compare_v2.forecast_inference_attempts(attempt_id) on delete restrict,
  attempt_started_at timestamptz,
  attempt_finished_at timestamptz,
  failure_classification text,
  unique (bounded_run_id, fixture_id),
  unique (bounded_run_id, slot_number)
);

-- A partial uniqueness constraint makes concurrency=1 durable even if two
-- scheduler processes race or one restarts.  An ambiguous active claim is not
-- auto-expired; it requires reconciliation rather than risking two live children.
create unique index bounded_shadow_one_active_claim_per_run_idx
  on compare_v2.bounded_shadow_run_fixtures(bounded_run_id)
  where claim_status in ('CLAIMED','ATTEMPT_STARTED');

create table compare_v2.bounded_shadow_run_events (
  id bigint generated always as identity primary key,
  bounded_run_id uuid not null references compare_v2.bounded_shadow_runs(bounded_run_id) on delete restrict,
  bounded_run_fixture_id uuid references compare_v2.bounded_shadow_run_fixtures(bounded_run_fixture_id) on delete restrict,
  attempt_id uuid references compare_v2.forecast_inference_attempts(attempt_id) on delete restrict,
  event_type text not null check (event_type in ('RUN_PREPARED','RUN_ARMED','RUN_STARTED','FIXTURE_CLAIMED','ATTEMPT_ASSOCIATED','CHILD_EMITTED','CHILD_FAILED','NEEDS_RECONCILIATION','RUN_STOPPED','SELECTION_COMPLETE','SETTLEMENT_PENDING','RUN_COMPLETE')),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  created_at timestamptz not null default clock_timestamp()
);

alter table compare_v2.bounded_shadow_runs enable row level security;
alter table compare_v2.bounded_shadow_run_fixtures enable row level security;
alter table compare_v2.bounded_shadow_run_events enable row level security;
alter table compare_v2.bounded_shadow_runs owner to winai_function_owner;
alter table compare_v2.bounded_shadow_run_fixtures owner to winai_function_owner;
alter table compare_v2.bounded_shadow_run_events owner to winai_function_owner;

set local role postgres;
revoke references (id) on table compare_v2.availability_ledger from winai_function_owner;
set local role winai_function_owner;

create function compare_v2.bounded_shadow_run_update_guard()
returns trigger language plpgsql security definer set search_path = compare_v2, pg_temp as $$
begin
  if old.bounded_run_id is distinct from new.bounded_run_id
     or old.config_version is distinct from new.config_version
     or old.config_json is distinct from new.config_json
     or old.config_hash is distinct from new.config_hash
     or old.created_at is distinct from new.created_at
     or old.max_distinct_fixtures is distinct from new.max_distinct_fixtures
     or old.selection_window_days is distinct from new.selection_window_days
     or old.concurrency_limit is distinct from new.concurrency_limit then
    raise exception using errcode='22023', message='compare_v2: bounded run configuration is immutable';
  end if;
  if not ((old.state='PREPARED' and new.state='ARMED_BUT_OFF')
       or (old.state='ARMED_BUT_OFF' and new.state='RUNNING')
       or (old.state='RUNNING' and new.state in ('STOPPED','SELECTION_COMPLETE'))
       or (old.state='SELECTION_COMPLETE' and new.state='SETTLEMENT_PENDING')
       or (old.state='SETTLEMENT_PENDING' and new.state='COMPLETE')) then
    raise exception using errcode='22023', message='compare_v2: invalid bounded run state transition';
  end if;
  if new.state='RUNNING' and (new.activated_at is null or new.selection_deadline is null or new.activation_control_event_id is null) then
    raise exception using errcode='22023', message='compare_v2: bounded run activation is incomplete';
  end if;
  if new.state='STOPPED' and new.stopped_at is null then
    raise exception using errcode='22023', message='compare_v2: stopped bounded run requires timestamp';
  end if;
  if new.state='COMPLETE' and new.completed_at is null then
    raise exception using errcode='22023', message='compare_v2: complete bounded run requires timestamp';
  end if;
  return new;
end $$;

create function compare_v2.bounded_shadow_claim_update_guard()
returns trigger language plpgsql security definer set search_path = compare_v2, pg_temp as $$
begin
  if old.bounded_run_fixture_id is distinct from new.bounded_run_fixture_id
     or old.bounded_run_id is distinct from new.bounded_run_id
     or old.fixture_id is distinct from new.fixture_id
     or old.slot_number is distinct from new.slot_number
     or old.schedule_ledger_id is distinct from new.schedule_ledger_id
     or old.candidate_source_ledger_ids is distinct from new.candidate_source_ledger_ids
     or old.claimed_at is distinct from new.claimed_at then
    raise exception using errcode='22023', message='compare_v2: bounded fixture claim is immutable';
  end if;
  if not ((old.claim_status='CLAIMED' and new.claim_status in ('ATTEMPT_STARTED','NEEDS_RECONCILIATION'))
       or (old.claim_status='ATTEMPT_STARTED' and new.claim_status in ('EMITTED','FAILED','NEEDS_RECONCILIATION'))) then
    raise exception using errcode='22023', message='compare_v2: invalid bounded fixture claim transition';
  end if;
  if old.attempt_id is not null and old.attempt_id is distinct from new.attempt_id then
    raise exception using errcode='22023', message='compare_v2: bounded claim attempt association is immutable';
  end if;
  if new.claim_status='ATTEMPT_STARTED' and (new.attempt_id is null or new.attempt_started_at is null) then
    raise exception using errcode='22023', message='compare_v2: attempt-started claim requires attempt association';
  end if;
  if new.claim_status in ('EMITTED','FAILED','NEEDS_RECONCILIATION') and new.attempt_finished_at is null then
    raise exception using errcode='22023', message='compare_v2: terminal bounded claim requires timestamp';
  end if;
  return new;
end $$;

create trigger trg_bounded_shadow_runs_guard before update on compare_v2.bounded_shadow_runs for each row execute function compare_v2.bounded_shadow_run_update_guard();
create trigger trg_bounded_shadow_runs_no_delete before delete on compare_v2.bounded_shadow_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_bounded_shadow_claims_guard before update on compare_v2.bounded_shadow_run_fixtures for each row execute function compare_v2.bounded_shadow_claim_update_guard();
create trigger trg_bounded_shadow_claims_no_delete before delete on compare_v2.bounded_shadow_run_fixtures for each row execute function compare_v2.reject_mutation();
create trigger trg_bounded_shadow_events_no_update before update on compare_v2.bounded_shadow_run_events for each row execute function compare_v2.reject_mutation();
create trigger trg_bounded_shadow_events_no_delete before delete on compare_v2.bounded_shadow_run_events for each row execute function compare_v2.reject_mutation();

-- Extends, rather than replaces, the one-shot configuration.  A bounded
-- session remains CANARY and preserves per-child concurrency=1/timeout=120.
create or replace function compare_v2.shadow_valid_canary_config(p_config jsonb)
returns boolean language sql stable security definer set search_path = compare_v2, pg_temp as $$
  select compare_v2.shadow_valid_artifact(p_config)
    and p_config->>'mode'='CANARY'
    and (
      (coalesce(p_config->>'max_targets_per_run','')='1' and coalesce(p_config->>'max_attempts_per_run','')='1' and coalesce(p_config->>'max_valid_emissions_per_run','')='1' and coalesce(p_config->>'concurrency','')='1' and coalesce(p_config->>'timeout_seconds','')='120' and not coalesce((p_config->>'bounded_mode')::boolean,false))
      or
      (coalesce((p_config->>'bounded_mode')::boolean,false) and coalesce(p_config->>'max_targets_per_run','')='20' and coalesce(p_config->>'max_attempts_per_run','')='20' and coalesce(p_config->>'max_valid_emissions_per_run','')='20' and coalesce(p_config->>'concurrency','')='1' and coalesce(p_config->>'timeout_seconds','')='120' and coalesce(p_config->>'selection_window_days','')='7')
    )
$$;

create function compare_v2.bounded_shadow_event(p_run_id uuid,p_claim_id uuid,p_attempt_id uuid,p_event text,p_payload jsonb)
returns void language plpgsql security definer set search_path = compare_v2, pg_temp as $$
begin
  insert into compare_v2.bounded_shadow_run_events(bounded_run_id,bounded_run_fixture_id,attempt_id,event_type,payload)
  values(p_run_id,p_claim_id,p_attempt_id,p_event,coalesce(p_payload,'{}'::jsonb));
end $$;

create function compare_v2.prepare_bounded_shadow_run(p_config jsonb,p_provenance jsonb)
returns uuid language plpgsql security definer set search_path = compare_v2, pg_temp as $$
declare v_run uuid; v_hash text;
begin
  if not compare_v2.shadow_valid_canary_config(p_config) or not coalesce((p_config->>'bounded_mode')::boolean,false)
     or jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023',message='compare_v2: invalid bounded run preparation';
  end if;
  v_hash:=compare_v2.canonical_jsonb_sha256(p_config);
  insert into compare_v2.bounded_shadow_runs(config_version,config_json,config_hash,state,max_distinct_fixtures,selection_window_days,concurrency_limit)
  values('bounded-prospective-shadow-v1',p_config,v_hash,'PREPARED',20,7,1) returning bounded_run_id into v_run;
  perform compare_v2.bounded_shadow_event(v_run,null,null,'RUN_PREPARED',p_provenance);
  return v_run;
end $$;

create function compare_v2.arm_bounded_shadow_run(p_run_id uuid,p_provenance jsonb)
returns void language plpgsql security definer set search_path = compare_v2, pg_temp as $$
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'operator_action_ref') then raise exception using errcode='22023',message='compare_v2: bounded arm provenance is incomplete'; end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  update compare_v2.bounded_shadow_runs set state='ARMED_BUT_OFF' where bounded_run_id=p_run_id and state='PREPARED';
  if not found then raise exception using errcode='22023',message='compare_v2: bounded run is not prepared'; end if;
  perform compare_v2.bounded_shadow_event(p_run_id,null,null,'RUN_ARMED',p_provenance);
end $$;

create function compare_v2.start_bounded_shadow_run(p_run_id uuid,p_provenance jsonb)
returns void language plpgsql security definer set search_path = compare_v2, pg_temp as $$
declare v_control jsonb; v_run compare_v2.bounded_shadow_runs%rowtype; v_now timestamptz:=clock_timestamp();
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'operator_action_ref') then raise exception using errcode='22023',message='compare_v2: bounded start provenance is incomplete'; end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  select * into v_run from compare_v2.bounded_shadow_runs where bounded_run_id=p_run_id for update;
  if not found or v_run.state<>'ARMED_BUT_OFF' then raise exception using errcode='22023',message='compare_v2: bounded run is not armed'; end if;
  v_control:=compare_v2.shadow_current_control_state();
  if not coalesce((v_control->>'enabled')::boolean,false) or v_control->>'mode'<>'CANARY' or coalesce((v_control->>'kill_switch_active')::boolean,true)
     or not coalesce((v_control->'canary_config'->>'bounded_mode')::boolean,false)
     or compare_v2.canonical_jsonb_sha256(v_control->'canary_config')<>v_run.config_hash then
    raise exception using errcode='55000',message='compare_v2: bounded run requires its exact active CANARY control config';
  end if;
  update compare_v2.bounded_shadow_runs set state='RUNNING',activated_at=v_now,selection_deadline=v_now+make_interval(days=>7),activation_control_event_id=(v_control->>'control_event_id')::bigint where bounded_run_id=p_run_id;
  perform compare_v2.bounded_shadow_event(p_run_id,null,null,'RUN_STARTED',p_provenance);
end $$;

-- The parameterized function is the single canonical candidate query.  The
-- existing zero-argument API remains a thin one-shot compatibility wrapper.
create function compare_v2.shadow_runner_discover_canary_candidate(p_bounded_run_id uuid)
returns table(fixture_id integer,schedule_ledger_id bigint,kickoff_at timestamptz,source_ledger_ids bigint[],discovered_at timestamptz)
language plpgsql security definer set search_path = compare_v2, pg_temp as $$
declare v_cutoff timestamptz:=clock_timestamp(); v_target compare_v2.availability_ledger%rowtype; v_history_ids bigint[];
begin
  with latest_schedule as (
    select distinct on (l.source_entity_key) l.*
    from compare_v2.availability_ledger l
    where l.source_type='fixture_schedule' and l.first_available_at<=v_cutoff
      and compare_v2.availability_revision_is_certified(l.id,v_cutoff)
    order by l.source_entity_key,l.first_available_at desc,l.id desc
  )
  select * into v_target from latest_schedule l
  where l.event_time>v_cutoff
    and coalesce(l.payload->>'fixture_id','') ~ '^[0-9]+$'
    and coalesce(l.payload->>'league_id','') ~ '^[0-9]+$'
    and (l.payload->>'league_id')::integer not in (27,390,486,609)
    and coalesce(l.payload->>'season_id','') ~ '^[0-9]+$'
    and coalesce(l.payload->>'home_team_id','') ~ '^[0-9]+$'
    and coalesce(l.payload->>'away_team_id','') ~ '^[0-9]+$'
    and l.payload ? 'kickoff_at'
    and (p_bounded_run_id is null or not exists(
      select 1 from compare_v2.bounded_shadow_run_fixtures c
      where c.bounded_run_id=p_bounded_run_id and c.fixture_id=(l.payload->>'fixture_id')::integer
    ))
  order by l.event_time,(l.payload->>'fixture_id')::integer,l.id limit 1;
  if v_target.id is null then return; end if;
  with latest_result as (
    select distinct on (l.source_entity_key) l.* from compare_v2.availability_ledger l
    where l.source_type='fixture_result' and l.first_available_at<=v_cutoff and l.event_time<v_target.event_time
      and compare_v2.availability_revision_is_certified(l.id,v_cutoff)
    order by l.source_entity_key,l.first_available_at desc,l.id desc
  ), latest_statistics as (
    select distinct on (l.source_entity_key) l.* from compare_v2.availability_ledger l
    where l.source_type='fixture_statistics_ft' and l.first_available_at<=v_cutoff and l.event_time<v_target.event_time
      and compare_v2.availability_revision_is_certified(l.id,v_cutoff)
    order by l.source_entity_key,l.first_available_at desc,l.id desc
  ), paired_history as (
    select r.id as ledger_id from latest_result r join latest_statistics s using(source_entity_key)
    where r.payload ?& array['ht_home','ht_away','ft_90_home','ft_90_away']
    union all
    select s.id as ledger_id from latest_result r join latest_statistics s using(source_entity_key)
    where r.payload ?& array['ht_home','ht_away','ft_90_home','ft_90_away']
  ) select coalesce(array_agg(ledger_id order by ledger_id),'{}'::bigint[]) into v_history_ids from paired_history;
  return query select (v_target.payload->>'fixture_id')::integer,v_target.id,v_target.event_time,array[v_target.id]||v_history_ids,v_cutoff;
end $$;

create or replace function compare_v2.shadow_runner_discover_canary_candidate()
returns table(fixture_id integer,schedule_ledger_id bigint,kickoff_at timestamptz,source_ledger_ids bigint[],discovered_at timestamptz)
language sql security definer set search_path = compare_v2, pg_temp as $$
  select * from compare_v2.shadow_runner_discover_canary_candidate(null::uuid)
$$;

create function compare_v2.claim_next_bounded_shadow_fixture(p_run_id uuid,p_provenance jsonb)
returns table(bounded_run_fixture_id uuid,fixture_id integer,slot_number integer,schedule_ledger_id bigint,source_ledger_ids bigint[]) language plpgsql security definer set search_path = compare_v2, pg_temp as $$
declare v_run compare_v2.bounded_shadow_runs%rowtype; v_candidate record; v_control jsonb; v_slot integer; v_claim uuid;
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'runner_invocation_ref') then raise exception using errcode='22023',message='compare_v2: bounded claim provenance is incomplete'; end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  select * into v_run from compare_v2.bounded_shadow_runs where bounded_run_id=p_run_id for update;
  if not found or v_run.state<>'RUNNING' then raise exception using errcode='55000',message='compare_v2: bounded run is not running'; end if;
  if clock_timestamp()>=v_run.selection_deadline then raise exception using errcode='55000',message='compare_v2: bounded selection deadline reached'; end if;
  v_control:=compare_v2.shadow_current_control_state();
  if not coalesce((v_control->>'enabled')::boolean,false) or (v_control->>'control_event_id')::bigint<>v_run.activation_control_event_id or coalesce((v_control->>'kill_switch_active')::boolean,true) then raise exception using errcode='55000',message='compare_v2: bounded control session is not active'; end if;
  if exists(select 1 from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=p_run_id and claim_status in ('CLAIMED','ATTEMPT_STARTED')) then raise exception using errcode='55000',message='compare_v2: bounded child execution already active'; end if;
  select * into v_candidate from compare_v2.shadow_runner_discover_canary_candidate(p_run_id);
  if v_candidate.fixture_id is null then return; end if;
  if exists(select 1 from compare_v2.bounded_shadow_run_fixtures c where c.bounded_run_id=p_run_id and c.fixture_id=v_candidate.fixture_id) then raise exception using errcode='55000',message='compare_v2: canonical bounded candidate was already consumed'; end if;
  select count(*)+1 into v_slot from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=p_run_id;
  if v_slot>v_run.max_distinct_fixtures then raise exception using errcode='55000',message='compare_v2: bounded fixture limit reached'; end if;
  insert into compare_v2.bounded_shadow_run_fixtures as c(bounded_run_id,fixture_id,slot_number,schedule_ledger_id,candidate_source_ledger_ids,claim_status)
  values(p_run_id,v_candidate.fixture_id,v_slot,v_candidate.schedule_ledger_id,v_candidate.source_ledger_ids,'CLAIMED') returning c.bounded_run_fixture_id into v_claim;
  perform compare_v2.bounded_shadow_event(p_run_id,v_claim,null,'FIXTURE_CLAIMED',p_provenance);
  return query select v_claim::uuid as bounded_run_fixture_id,v_candidate.fixture_id::integer as fixture_id,v_slot::integer as slot_number,v_candidate.schedule_ledger_id::bigint as schedule_ledger_id,v_candidate.source_ledger_ids::bigint[] as source_ledger_ids;
end $$;

create function compare_v2.finalize_bounded_shadow_claim(p_run_id uuid,p_claim_id uuid,p_provenance jsonb)
returns text language plpgsql security definer set search_path = compare_v2, pg_temp as $$
declare v_claim compare_v2.bounded_shadow_run_fixtures%rowtype; v_terminal text; v_max integer;
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'runner_invocation_ref') then raise exception using errcode='22023',message='compare_v2: bounded claim finalization provenance is incomplete'; end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  select * into v_claim from compare_v2.bounded_shadow_run_fixtures where bounded_run_fixture_id=p_claim_id and bounded_run_id=p_run_id for update;
  if not found then raise exception using errcode='22023',message='compare_v2: bounded claim not found'; end if;
  if v_claim.claim_status in ('EMITTED','FAILED','NEEDS_RECONCILIATION') then return v_claim.claim_status; end if;
  if v_claim.claim_status='CLAIMED' then
    update compare_v2.bounded_shadow_run_fixtures set claim_status='NEEDS_RECONCILIATION',attempt_finished_at=clock_timestamp(),failure_classification='CRASH_BEFORE_ATTEMPT_ASSOCIATION' where bounded_run_fixture_id=p_claim_id;
    perform compare_v2.bounded_shadow_event(p_run_id,p_claim_id,null,'NEEDS_RECONCILIATION',p_provenance);
    -- A persisted claim consumes its slot even when the process crashed before
    -- attempt association.  At the final slot, selection must still close;
    -- reconciliation then remains a separate fail-closed settlement gate.
    select max_distinct_fixtures into v_max from compare_v2.bounded_shadow_runs where bounded_run_id=p_run_id;
    if (select count(*) from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=p_run_id)>=v_max then
      update compare_v2.bounded_shadow_runs set state='SELECTION_COMPLETE' where bounded_run_id=p_run_id and state='RUNNING';
      if found then
        perform compare_v2.bounded_shadow_event(p_run_id,null,null,'SELECTION_COMPLETE',p_provenance);
      end if;
    end if;
    return 'NEEDS_RECONCILIATION';
  end if;
  if exists(select 1 from compare_v2.forecast_emissions where attempt_id=v_claim.attempt_id) then v_terminal:='EMITTED';
  elsif exists(select 1 from compare_v2.shadow_attempt_outcomes where attempt_id=v_claim.attempt_id and outcome in ('AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION','SCORER_FAILURE','PACKAGE_MISMATCH','PROVENANCE_MISMATCH','KICKOFF_CROSSED','PERSISTENCE_FAILURE')) then v_terminal:='FAILED';
  else raise exception using errcode='55000',message='compare_v2: bounded claim has no terminal child outcome'; end if;
  update compare_v2.bounded_shadow_run_fixtures set claim_status=v_terminal,attempt_finished_at=clock_timestamp(),failure_classification=case when v_terminal='FAILED' then 'CHILD_TERMINAL_FAILURE' else null end where bounded_run_fixture_id=p_claim_id;
  perform compare_v2.bounded_shadow_event(p_run_id,p_claim_id,v_claim.attempt_id,case when v_terminal='EMITTED' then 'CHILD_EMITTED' else 'CHILD_FAILED' end,p_provenance);
  select max_distinct_fixtures into v_max from compare_v2.bounded_shadow_runs where bounded_run_id=p_run_id;
  if (select count(*) from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=p_run_id)>=v_max then
    update compare_v2.bounded_shadow_runs set state='SELECTION_COMPLETE' where bounded_run_id=p_run_id and state='RUNNING';
    perform compare_v2.bounded_shadow_event(p_run_id,null,null,'SELECTION_COMPLETE',p_provenance);
  end if;
  return v_terminal;
end $$;

create function compare_v2.stop_bounded_shadow_run(p_run_id uuid,p_reason text,p_provenance jsonb)
returns void language plpgsql security definer set search_path = compare_v2, pg_temp as $$
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'operator_action_ref') or coalesce(btrim(p_reason),'')='' then raise exception using errcode='22023',message='compare_v2: bounded stop provenance is incomplete'; end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  update compare_v2.bounded_shadow_runs set state='STOPPED',stopped_at=clock_timestamp(),terminal_reason=p_reason where bounded_run_id=p_run_id and state='RUNNING';
  if not found then raise exception using errcode='22023',message='compare_v2: only a running bounded run may stop'; end if;
  perform compare_v2.bounded_shadow_event(p_run_id,null,null,'RUN_STOPPED',jsonb_build_object('reason',p_reason)||p_provenance);
end $$;

-- This is deliberately an advance operation, not an arbitrary state setter.
-- A post-match closure requires certified result and full-time-statistics
-- revisions that arrived after the emitted attempt cutoff and were not in the
-- frozen pre-match source set. Selector evaluation remains read-only forensic
-- work and is not fabricated as a bounded runtime write.
create function compare_v2.advance_bounded_shadow_run_lifecycle(p_run_id uuid,p_provenance jsonb)
returns text language plpgsql security definer set search_path = compare_v2, pg_temp as $$
declare
  v_run compare_v2.bounded_shadow_runs%rowtype;
  v_now timestamptz:=clock_timestamp();
  v_claims integer; v_active integer; v_emitted integer; v_failed integer;
  v_reconciliation integer; v_postmatch_pending integer; v_cause text;
  v_payload jsonb;
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'runner_invocation_ref') then
    raise exception using errcode='22023',message='compare_v2: bounded lifecycle provenance is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  select * into v_run from compare_v2.bounded_shadow_runs where bounded_run_id=p_run_id for update;
  if not found then raise exception using errcode='22023',message='compare_v2: bounded run not found'; end if;
  if v_run.state in ('STOPPED','COMPLETE') then return v_run.state; end if;
  select count(*),
    count(*) filter(where claim_status in ('CLAIMED','ATTEMPT_STARTED')),
    count(*) filter(where claim_status='EMITTED'),
    count(*) filter(where claim_status='FAILED'),
    count(*) filter(where claim_status='NEEDS_RECONCILIATION')
  into v_claims,v_active,v_emitted,v_failed,v_reconciliation
  from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=p_run_id;
  if v_run.state='RUNNING' then
    if v_claims>=v_run.max_distinct_fixtures then v_cause:='MAX_DISTINCT_FIXTURES_CONSUMED';
    elsif v_now>=v_run.selection_deadline then v_cause:='SELECTION_DEADLINE_REACHED';
    else raise exception using errcode='55000',message='compare_v2: bounded selection remains active'; end if;
    v_payload:=jsonb_build_object('old_state','RUNNING','new_state','SELECTION_COMPLETE','cause',v_cause,'claim_count',v_claims,'active_claim_count',v_active,'emitted_claim_count',v_emitted,'failed_claim_count',v_failed,'needs_reconciliation_count',v_reconciliation);
    update compare_v2.bounded_shadow_runs set state='SELECTION_COMPLETE' where bounded_run_id=p_run_id;
    perform compare_v2.bounded_shadow_event(p_run_id,null,null,'SELECTION_COMPLETE',v_payload||p_provenance);
    return 'SELECTION_COMPLETE';
  end if;
  if v_run.state='SELECTION_COMPLETE' then
    if v_active<>0 then raise exception using errcode='55000',message='compare_v2: bounded selection has active child execution'; end if;
    if v_reconciliation<>0 then raise exception using errcode='55000',message='compare_v2: bounded selection requires reconciliation'; end if;
    v_payload:=jsonb_build_object('old_state','SELECTION_COMPLETE','new_state','SETTLEMENT_PENDING','cause','SELECTION_CLOSED_CHILDREN_TERMINAL','claim_count',v_claims,'emitted_claim_count',v_emitted,'failed_claim_count',v_failed);
    update compare_v2.bounded_shadow_runs set state='SETTLEMENT_PENDING' where bounded_run_id=p_run_id;
    perform compare_v2.bounded_shadow_event(p_run_id,null,null,'SETTLEMENT_PENDING',v_payload||p_provenance);
    return 'SETTLEMENT_PENDING';
  end if;
  if v_run.state='SETTLEMENT_PENDING' then
    if v_active<>0 or v_reconciliation<>0 then raise exception using errcode='55000',message='compare_v2: bounded settlement has nonterminal child state'; end if;
    select count(*) into v_postmatch_pending
    from compare_v2.bounded_shadow_run_fixtures c
    left join compare_v2.forecast_inference_attempts a on a.attempt_id=c.attempt_id
    left join compare_v2.forecast_emissions e on e.attempt_id=c.attempt_id
    where c.bounded_run_id=p_run_id and c.claim_status='EMITTED' and (
      a.attempt_id is null or e.emission_id is null or e.source_revision_set_hash is null
      or not exists (
        select 1 from compare_v2.availability_ledger l
        where l.source_type='fixture_result' and l.source_entity_key='fixture:'||c.fixture_id
          and l.source_quality_state='certified' and l.temporal_kind='observed_event'
          and l.first_available_at>a.availability_cutoff_at and l.first_available_at>e.forecast_emitted_at
          and l.payload->>'status'='FT' and l.payload->>'score_semantics'='REGULATION_90_FROM_2ND_HALF'
          and compare_v2.availability_revision_is_certified(l.id,v_now)
          and not exists(select 1 from compare_v2.availability_source_set_members m where m.source_revision_set_hash=e.source_revision_set_hash and m.ledger_id=l.id)
      )
      or not exists (
        select 1 from compare_v2.availability_ledger l
        where l.source_type='fixture_statistics_ft' and l.source_entity_key='fixture:'||c.fixture_id
          and l.source_quality_state='certified' and l.temporal_kind='observed_event'
          and l.first_available_at>a.availability_cutoff_at and l.first_available_at>e.forecast_emitted_at
          and l.payload->>'status'='FT' and l.payload->>'metric_schema_version'='1.0.0'
          and l.payload->>'ingestion_mode'=l.ingestion_mode
          and jsonb_typeof(l.payload->'statistics')='object' and jsonb_typeof(l.payload->'coverage')='object'
          and compare_v2.availability_revision_is_certified(l.id,v_now)
          and not exists(select 1 from compare_v2.availability_source_set_members m where m.source_revision_set_hash=e.source_revision_set_hash and m.ledger_id=l.id)
      )
    );
    if v_postmatch_pending<>0 then raise exception using errcode='55000',message='compare_v2: bounded settlement post-match closure is pending'; end if;
    v_payload:=jsonb_build_object('old_state','SETTLEMENT_PENDING','new_state','COMPLETE','cause','ALL_EMITTED_CLAIMS_HAVE_CERTIFIED_POSTMATCH_CLOSURE','claim_count',v_claims,'emitted_claim_count',v_emitted,'failed_claim_count',v_failed,'postmatch_pending_count',v_postmatch_pending);
    update compare_v2.bounded_shadow_runs set state='COMPLETE',completed_at=v_now where bounded_run_id=p_run_id;
    perform compare_v2.bounded_shadow_event(p_run_id,null,null,'RUN_COMPLETE',v_payload||p_provenance);
    return 'COMPLETE';
  end if;
  raise exception using errcode='22023',message='compare_v2: bounded lifecycle state is invalid';
end $$;

-- The historical V2 signature remains the one-shot entrypoint.  In a bounded
-- control session its retry token is a claim identity and is validated before
-- the attempt is inserted.  The claim/attempt association occurs in the same
-- transaction, so the runtime cannot create an unclaimed bounded attempt.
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
  v_cutoff timestamptz := clock_timestamp(); v_control_id bigint; v_schedule compare_v2.availability_ledger%rowtype;
  v_source_hash text; v_gate jsonb; v_status text; v_reasons jsonb := '[]'::jsonb; v_candidate text;
  v_existing compare_v2.forecast_inference_attempts%rowtype; v_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_config jsonb; v_count integer; v_max integer; v_bounded boolean; v_claim compare_v2.bounded_shadow_run_fixtures%rowtype;
  v_run compare_v2.bounded_shadow_runs%rowtype;
begin
  if jsonb_typeof(p_provenance)<>'object' or not (p_provenance ? 'runner_invocation_ref') then
    raise exception using errcode='22023',message='compare_v2: shadow attempt provenance is incomplete';
  end if;
  v_control_id:=compare_v2.shadow_assert_execution_gate(p_artifact);
  v_config:=compare_v2.shadow_current_control_state()->'canary_config';
  v_bounded:=coalesce((v_config->>'bounded_mode')::boolean,false);
  if v_bounded then
    if coalesce(p_explicit_retry_token,'') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode='22023',message='compare_v2: bounded execution requires a durable claim identity';
    end if;
    select c.* into v_claim from compare_v2.bounded_shadow_run_fixtures c
    where c.bounded_run_fixture_id=p_explicit_retry_token::uuid for update;
    if not found then raise exception using errcode='22023',message='compare_v2: bounded claim does not exist'; end if;
    perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||v_claim.bounded_run_id::text,0));
    select r.* into v_run from compare_v2.bounded_shadow_runs r where r.bounded_run_id=v_claim.bounded_run_id for update;
    if not found or v_run.state<>'RUNNING' or v_run.activation_control_event_id<>v_control_id
       or v_claim.fixture_id<>p_fixture_id or v_claim.candidate_source_ledger_ids is distinct from p_source_ledger_ids
       or v_claim.claim_status not in ('CLAIMED','ATTEMPT_STARTED') then
      raise exception using errcode='22023',message='compare_v2: bounded claim does not authorize this attempt';
    end if;
  end if;
  select * into v_schedule from compare_v2.availability_revision_as_of('fixture_schedule','fixture:'||p_fixture_id,v_cutoff);
  if v_schedule.id is null then v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('TARGET_SCHEDULE_NOT_CERTIFIED_AS_OF_CUTOFF');
  elsif v_schedule.event_time<=v_cutoff then v_status:='AVAILABILITY_VIOLATION'; v_reasons:=jsonb_build_array('TARGET_KICKOFF_NOT_FUTURE_AT_CUTOFF');
  elsif p_source_ledger_ids is null or cardinality(p_source_ledger_ids)=0 then v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('SOURCE_SET_NOT_PROVIDED');
  else
    v_source_hash:=compare_v2.register_availability_source_set(p_source_ledger_ids);
    if not exists(select 1 from compare_v2.availability_source_set_members m where m.source_revision_set_hash=v_source_hash and m.ledger_id=v_schedule.id) then
      v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('TARGET_SCHEDULE_MISSING_FROM_SOURCE_SET');
    elsif exists(select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.id<>v_schedule.id and l.event_time>=v_schedule.event_time) then
      v_status:='AVAILABILITY_VIOLATION'; v_reasons:=jsonb_build_array('SPORTS_TIME_SOURCE_NOT_BEFORE_TARGET_KICKOFF');
    else
      v_gate:=compare_v2.evaluate_availability_gate(v_source_hash,v_cutoff); v_status:=v_gate->>'status';
      if v_status='AVAILABILITY_CERTIFIED' and (not exists(select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.source_type='fixture_result') or not exists(select 1 from compare_v2.availability_source_set_members m join compare_v2.availability_ledger l on l.id=m.ledger_id where m.source_revision_set_hash=v_source_hash and l.source_type='fixture_statistics_ft')) then
        v_status:='AVAILABILITY_INCOMPLETE'; v_reasons:=jsonb_build_array('REQUIRED_HISTORICAL_SOURCE_TYPE_MISSING');
      elsif v_status<>'AVAILABILITY_CERTIFIED' then v_reasons:=jsonb_build_array('SOURCE_SET_'||v_status); end if;
    end if;
  end if;
  v_candidate:=compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',p_fixture_id,'schedule_ledger_id',v_schedule.id,'source_set_hash',v_source_hash,'artifact',p_artifact,'explicit_retry_token',p_explicit_retry_token));
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_candidate:'||v_candidate,0));
  select * into v_existing from compare_v2.forecast_inference_attempts where shadow_candidate_key=v_candidate;
  if found then
    if v_bounded and (v_claim.claim_status='CLAIMED' or v_claim.attempt_id is distinct from v_existing.attempt_id) then
      raise exception using errcode='22023',message='compare_v2: bounded duplicate attempt association is inconsistent';
    end if;
    return query select v_existing.attempt_id,v_existing.availability_status,v_existing.reason_codes,true; return;
  end if;
  v_max:=(v_config->>'max_attempts_per_run')::integer;
  select count(*) into v_count from compare_v2.forecast_inference_attempts where shadow_control_event_id=v_control_id;
  if v_count>=v_max then raise exception using errcode='55000',message='compare_v2: canary attempt limit reached'; end if;
  insert into compare_v2.forecast_inference_attempts(fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,deployment_manifest_hash,contract_registry_hash,universe_version,availability_status,reason_codes,shadow_candidate_key,shadow_control_event_id,bridge_provenance_hash,deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,requested_source_revision_set_hash,explicit_retry_token)
  values(p_fixture_id,v_cutoff,v_schedule.id,p_artifact->>'deployment_manifest_sha256',p_artifact->>'selector_registry_sha256',p_artifact->>'universe_version',v_status,v_reasons,v_candidate,v_control_id,p_artifact->>'bridge_sha256',p_artifact->>'deployment_manifest_internal_hash',p_artifact->>'selector_registry_sha256',p_artifact->>'source_dependency_manifest_sha256',v_source_hash,p_explicit_retry_token) returning * into v_attempt;
  if v_bounded then
    update compare_v2.bounded_shadow_run_fixtures set claim_status='ATTEMPT_STARTED',attempt_id=v_attempt.attempt_id,attempt_started_at=clock_timestamp() where bounded_run_fixture_id=v_claim.bounded_run_fixture_id;
    perform compare_v2.bounded_shadow_event(v_run.bounded_run_id,v_claim.bounded_run_fixture_id,v_attempt.attempt_id,'ATTEMPT_ASSOCIATED',p_provenance);
  end if;
  if v_status<>'AVAILABILITY_CERTIFIED' then perform compare_v2.shadow_insert_attempt_outcome(v_attempt.attempt_id,v_status,v_reasons,p_provenance,true); end if;
  return query select v_attempt.attempt_id,v_attempt.availability_status,v_attempt.reason_codes,false;
end $$;

revoke all on table compare_v2.bounded_shadow_runs,compare_v2.bounded_shadow_run_fixtures,compare_v2.bounded_shadow_run_events from public,anon,authenticated,service_role,compare_v2_shadow_runtime,compare_v2_shadow_runner_login;
revoke all on function compare_v2.bounded_shadow_run_update_guard(),compare_v2.bounded_shadow_claim_update_guard(),compare_v2.bounded_shadow_event(uuid,uuid,uuid,text,jsonb),compare_v2.prepare_bounded_shadow_run(jsonb,jsonb),compare_v2.arm_bounded_shadow_run(uuid,jsonb),compare_v2.start_bounded_shadow_run(uuid,jsonb),compare_v2.claim_next_bounded_shadow_fixture(uuid,jsonb),compare_v2.finalize_bounded_shadow_claim(uuid,uuid,jsonb),compare_v2.stop_bounded_shadow_run(uuid,text,jsonb),compare_v2.advance_bounded_shadow_run_lifecycle(uuid,jsonb),compare_v2.shadow_runner_discover_canary_candidate(uuid) from public,anon,authenticated,service_role,compare_v2_shadow_runtime,compare_v2_shadow_runner_login;
grant execute on function compare_v2.prepare_bounded_shadow_run(jsonb,jsonb),compare_v2.arm_bounded_shadow_run(uuid,jsonb),compare_v2.start_bounded_shadow_run(uuid,jsonb),compare_v2.stop_bounded_shadow_run(uuid,text,jsonb) to postgres;
grant execute on function compare_v2.claim_next_bounded_shadow_fixture(uuid,jsonb),compare_v2.finalize_bounded_shadow_claim(uuid,uuid,jsonb) to compare_v2_shadow_runtime;
grant execute on function compare_v2.claim_next_bounded_shadow_fixture(uuid,jsonb),compare_v2.finalize_bounded_shadow_claim(uuid,uuid,jsonb) to postgres;
grant execute on function compare_v2.advance_bounded_shadow_run_lifecycle(uuid,jsonb) to compare_v2_shadow_runtime,postgres;

comment on table compare_v2.bounded_shadow_runs is 'Durable bounded prospective shadow run state; control events authorize a session but do not replace this identity.';
comment on table compare_v2.bounded_shadow_run_fixtures is 'Append-only fixture slot claims. A claim permanently consumes its run slot; no retry or lease expiry is permitted.';
comment on table compare_v2.bounded_shadow_run_events is 'Append-only bounded-run audit ledger. It is intentionally separate because existing control and attempt ledgers cannot represent run events without overloading their semantics.';

reset role;
commit;
