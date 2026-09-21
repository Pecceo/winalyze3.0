begin;

-- A bounded run is intentionally reusable across separately authorized ticks,
-- but every tick executes inside a fresh append-only shadow control session.
-- This migration adds the missing atomic OFF -> enabled/rebound transition.
set local lock_timeout = '5s';
set local statement_timeout = '120s';
set local role winai_function_owner;

create or replace function compare_v2.bounded_shadow_run_update_guard()
returns trigger
language plpgsql
security definer
set search_path = compare_v2, pg_temp
as $$
declare
  v_new_control compare_v2.shadow_control_events%rowtype;
  v_previous_control compare_v2.shadow_control_events%rowtype;
  v_previous_enable compare_v2.shadow_control_events%rowtype;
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

  -- The only permitted RUNNING -> RUNNING update is a structurally proven
  -- activation-session rebind performed after a new immutable enable event.
  if old.state='RUNNING' and new.state='RUNNING' then
    if (to_jsonb(new)-'activation_control_event_id')
       is distinct from
       (to_jsonb(old)-'activation_control_event_id') then
      raise exception using errcode='22023', message='compare_v2: bounded resume may only change activation control binding';
    end if;
    if new.activation_control_event_id is null
       or new.activation_control_event_id is not distinct from old.activation_control_event_id then
      raise exception using errcode='22023', message='compare_v2: bounded resume requires a new activation control event';
    end if;

    select * into v_new_control
    from compare_v2.shadow_control_events
    where id=new.activation_control_event_id;
    if not found
       or v_new_control.event_type<>'SHADOW_ENABLED'
       or v_new_control.mode<>'CANARY'
       or exists(select 1 from compare_v2.shadow_control_events where id>v_new_control.id)
       or compare_v2.canonical_jsonb_sha256(v_new_control.canary_config)<>old.config_hash
       or v_new_control.provenance->>'bounded_resume_run_id' is distinct from old.bounded_run_id::text
       or v_new_control.provenance->>'resume_from_control_event_id' is distinct from old.activation_control_event_id::text then
      raise exception using errcode='22023', message='compare_v2: bounded resume control event is invalid';
    end if;

    select * into v_previous_control
    from compare_v2.shadow_control_events
    where id<v_new_control.id
    order by id desc
    limit 1;
    select * into v_previous_enable
    from compare_v2.shadow_control_events
    where id<v_new_control.id and event_type='SHADOW_ENABLED'
    order by id desc
    limit 1;
    if v_previous_control.id is null
       or v_previous_control.event_type<>'SHADOW_DISABLED'
       or v_previous_enable.id is distinct from old.activation_control_event_id then
      raise exception using errcode='22023', message='compare_v2: bounded resume control history is invalid';
    end if;
    if clock_timestamp()>=old.selection_deadline then
      raise exception using errcode='55000', message='compare_v2: bounded selection deadline reached';
    end if;
    if exists(
      select 1 from compare_v2.bounded_shadow_run_fixtures
      where bounded_run_id=old.bounded_run_id
        and claim_status in ('CLAIMED','ATTEMPT_STARTED')
    ) then
      raise exception using errcode='55000', message='compare_v2: bounded child execution already active';
    end if;
    if (select count(*) from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=old.bounded_run_id)>=old.max_distinct_fixtures then
      raise exception using errcode='55000', message='compare_v2: bounded fixture limit reached';
    end if;
    if exists(
      select 1 from compare_v2.bounded_shadow_runs
      where bounded_run_id<>old.bounded_run_id and state='RUNNING'
    ) then
      raise exception using errcode='55000', message='compare_v2: another bounded run is active';
    end if;
    return new;
  end if;

  -- Starting an armed run establishes its first binding.  Every later state
  -- transition must retain that binding; rebinding is handled only above.
  if old.activation_control_event_id is distinct from new.activation_control_event_id
     and not (
       old.state='ARMED_BUT_OFF'
       and new.state='RUNNING'
       and old.activation_control_event_id is null
       and new.activation_control_event_id is not null
     ) then
    raise exception using errcode='22023', message='compare_v2: activation control binding is immutable outside bounded resume';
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
end
$$;

create function compare_v2.resume_bounded_shadow_run(
  p_run_id uuid,
  p_provenance jsonb
)
returns bigint
language plpgsql
security definer
set search_path = compare_v2, pg_temp
as $$
declare
  v_run compare_v2.bounded_shadow_runs%rowtype;
  v_latest_control compare_v2.shadow_control_events%rowtype;
  v_latest_enable compare_v2.shadow_control_events%rowtype;
  v_new_control_id bigint;
  v_resume_provenance jsonb;
begin
  if p_run_id is null
     or jsonb_typeof(p_provenance)<>'object'
     or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023', message='compare_v2: bounded resume provenance is incomplete';
  end if;

  -- Serialize every control-plane transition, then the target run.  The
  -- shadow event insert and run rebind commit or roll back together.
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:shadow_control',0));
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:bounded_run:'||p_run_id::text,0));
  select * into v_run
  from compare_v2.bounded_shadow_runs
  where bounded_run_id=p_run_id
  for update;
  if not found then
    raise exception using errcode='22023', message='compare_v2: bounded run not found';
  end if;
  if v_run.state<>'RUNNING' then
    raise exception using errcode='55000', message='compare_v2: bounded run is not running';
  end if;
  if clock_timestamp()>=v_run.selection_deadline then
    raise exception using errcode='55000', message='compare_v2: bounded selection deadline reached';
  end if;

  select * into v_latest_control
  from compare_v2.shadow_control_events
  order by id desc
  limit 1;
  select * into v_latest_enable
  from compare_v2.shadow_control_events
  where event_type='SHADOW_ENABLED'
  order by id desc
  limit 1;
  if v_latest_control.id is null
     or v_latest_control.event_type<>'SHADOW_DISABLED' then
    raise exception using errcode='55000', message='compare_v2: shadow must be disabled before bounded resume';
  end if;
  if v_latest_enable.id is distinct from v_run.activation_control_event_id then
    raise exception using errcode='55000', message='compare_v2: bounded run is not bound to the immediately preceding activation session';
  end if;
  if exists(
    select 1 from compare_v2.bounded_shadow_runs
    where bounded_run_id<>p_run_id and state='RUNNING'
  ) then
    raise exception using errcode='55000', message='compare_v2: another bounded run is active';
  end if;
  if exists(
    select 1 from compare_v2.bounded_shadow_run_fixtures
    where bounded_run_id=p_run_id
      and claim_status in ('CLAIMED','ATTEMPT_STARTED')
  ) then
    raise exception using errcode='55000', message='compare_v2: bounded child execution already active';
  end if;
  if (select count(*) from compare_v2.bounded_shadow_run_fixtures where bounded_run_id=p_run_id)>=v_run.max_distinct_fixtures then
    raise exception using errcode='55000', message='compare_v2: bounded fixture limit reached';
  end if;

  v_resume_provenance:=p_provenance || jsonb_build_object(
    'bounded_resume_run_id',p_run_id::text,
    'resume_from_control_event_id',v_run.activation_control_event_id
  );
  v_new_control_id:=compare_v2.shadow_record_control_event(
    'SHADOW_ENABLED',
    v_run.config_json,
    v_resume_provenance
  );
  update compare_v2.bounded_shadow_runs
  set activation_control_event_id=v_new_control_id
  where bounded_run_id=p_run_id;
  if not found then
    raise exception using errcode='55000', message='compare_v2: bounded resume rebind failed';
  end if;
  return v_new_control_id;
end
$$;

revoke all on function compare_v2.resume_bounded_shadow_run(uuid,jsonb)
  from public, anon, authenticated, service_role,
       compare_v2_shadow_runtime, compare_v2_shadow_runner_login;
grant execute on function compare_v2.resume_bounded_shadow_run(uuid,jsonb)
  to postgres;

reset role;
commit;
