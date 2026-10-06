begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- Version only the non-behavioral point-in-time feature iteration patch.
-- The serving contract, model artifacts, selector registry and timeout remain unchanged.
insert into compare_v2.producer_releases (
  producer_release_id,app_release_key,package_manifest_sha256,
  deployment_manifest_hash,deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,bridge_provenance_hash,universe_version,
  lookahead,max_attempts_per_cycle,max_claims_per_batch
) values (
  'compare_v2_producer_1_1_1','compare_v2_app_v2',
  '69ac9bae99c7381c3f5b36e9de561d80f146c41d391fed61d76d152d7d8180a3',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'e6c8a62c90cffb9ab02bf4e4122c669e9de79b201c654ba3867f431482b3961d',
  'future_winalyze_v1_excludes_27_390_486_609',interval '7 days',3,20
);

set local role winai_function_owner;

create or replace function compare_v2.producer_persist_emission_v2(
  p_claim_attempt_id uuid,p_selector_outputs jsonb,p_selector_status_summary jsonb,
  p_availability_notes jsonb,p_provenance_root_hash text
) returns uuid
language plpgsql volatile security definer set search_path='' as $$
declare v_pa compare_v2.producer_claim_attempts%rowtype; v_claim compare_v2.producer_claims%rowtype;
  v_attempt compare_v2.forecast_inference_attempts%rowtype; v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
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
  select count(distinct selector->>'selector_id') into v_unique from jsonb_array_elements(p_selector_outputs->'selectors') selector;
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
  if v_release.producer_release_id not in ('compare_v2_producer_1_1_0','compare_v2_producer_1_1_1')
    or v_release.app_release_key <> 'compare_v2_app_v2' then
    raise exception using errcode='22023',message='compare_v2: Wave 1 release identity mismatch';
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
    or jsonb_array_length(v_markets->'c16_uo_home_away'->'outcomes')<>20 then
    raise exception using errcode='22023',message='compare_v2: producer emission fails the app serving contract';
  end if;

  update compare_v2.producer_claim_attempts set state='SUCCEEDED',finished_at=clock_timestamp()
    where claim_attempt_id=p_claim_attempt_id;
  update compare_v2.producer_claims set state='SUCCEEDED',emission_id=v_emission,
    lease_expires_at=null,completed_at=clock_timestamp() where producer_claim_id=v_claim.producer_claim_id;
  return v_emission;
end $$;

revoke all on function compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)
  from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)
  to compare_v2_producer_runtime;

reset role;
commit;
