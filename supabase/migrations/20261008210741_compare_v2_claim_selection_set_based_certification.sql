begin;

set local role winai_function_owner;

-- Preserve the producer claim contract while replacing the row-by-row
-- certification predicate with one set-based snapshot per claim phase.
-- availability_revision_is_certified remains authoritative elsewhere; this
-- is its exact relational expansion for the latency-sensitive claim path.
create or replace function compare_v2.producer_claim_next(p_batch_id uuid)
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
      with latest_certification_event as materialized (
        select distinct on (e.ledger_id) e.ledger_id,e.event_type
        from compare_v2.availability_revision_events e
        where e.event_at<=v_batch.cutoff_at
        order by e.ledger_id,e.event_at desc,e.id desc
      ), latest_schedule as (
        select distinct on (l.source_entity_key) l.*
        from compare_v2.availability_ledger l
        join latest_certification_event e on e.ledger_id=l.id and e.event_type='certified'
        where l.source_type='fixture_schedule'
          and l.source_quality_state='certified'
          and l.availability_certification_basis='live_system_observation'
          and l.first_available_at<=v_batch.cutoff_at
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
      with latest_certification_event as materialized (
        select distinct on (e.ledger_id) e.ledger_id,e.event_type
        from compare_v2.availability_revision_events e
        where e.event_at<=v_batch.cutoff_at
        order by e.ledger_id,e.event_at desc,e.id desc
      ), certified_history as materialized (
        select l.*
        from compare_v2.availability_ledger l
        join latest_certification_event e on e.ledger_id=l.id and e.event_type='certified'
        where l.source_type in ('fixture_result','fixture_statistics_ft')
          and l.source_quality_state='certified'
          and l.availability_certification_basis='live_system_observation'
          and l.first_available_at<=v_batch.cutoff_at
          and l.event_time<v_schedule.event_time
      ), latest_result as (
        select distinct on (l.source_entity_key) l.* from certified_history l
        where l.source_type='fixture_result'
        order by l.source_entity_key,l.first_available_at desc,l.id desc
      ), latest_statistics as (
        select distinct on (l.source_entity_key) l.* from certified_history l
        where l.source_type='fixture_statistics_ft'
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

comment on function compare_v2.producer_claim_next(uuid) is
  'Claims the next prospective Compare V2 fixture with set-based PIT certification lookup; claim ordering, source selection, retry, idempotency, and ACL contracts are unchanged.';

reset role;

commit;
