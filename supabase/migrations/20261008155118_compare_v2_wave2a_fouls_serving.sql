begin;

set local lock_timeout = '5s';
set local statement_timeout = '120s';

insert into compare_v2.app_serving_releases (
  release_key,serving_contract_version,deployment_manifest_hash,
  deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,universe_version
) values (
  'compare_v2_app_v3','3.0.0',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'future_winalyze_v1_excludes_27_390_486_609'
);

insert into compare_v2.producer_releases (
  producer_release_id,app_release_key,package_manifest_sha256,
  deployment_manifest_hash,deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,bridge_provenance_hash,universe_version,
  lookahead,max_attempts_per_cycle,max_claims_per_batch
) values (
  'compare_v2_producer_1_2_0','compare_v2_app_v3',
  '568c4549949eb062207d18644ac5a5f958f6346bacdcb721d1c9240ef21884b0',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'e6c8a62c90cffb9ab02bf4e4122c669e9de79b201c654ba3867f431482b3961d',
  'future_winalyze_v1_excludes_27_390_486_609',interval '7 days',3,20
);

set local role winai_function_owner;

create function public.get_compare_v2_fixture_payload_v3(p_fixture_id integer)
returns table (
  fixture_id integer,
  emission_id uuid,
  emitted_at timestamptz,
  feature_snapshot_id text,
  source_revision_set_hash text,
  deployment_manifest_hash text,
  deployment_manifest_internal_hash text,
  selector_registry_hash text,
  source_dependency_manifest_hash text,
  universe_version text,
  provenance_root_hash text,
  serving_contract_version text,
  readiness text,
  markets jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_base record;
  v_outputs jsonb;
  v_selector jsonb;
  v_value jsonb;
  v_markets jsonb;
  v_line numeric;
  v_home numeric;
  v_away numeric;
  v_total numeric;
  v_over numeric;
  v_under numeric;
  v_mass numeric;
  v_market_count integer;
begin
  if p_fixture_id is null or p_fixture_id <= 0 then
    return;
  end if;

  select * into v_base
  from public.get_compare_v2_fixture_payload_v2(p_fixture_id);
  if not found or v_base.readiness <> 'READY' then
    return;
  end if;

  select e.selector_outputs into v_outputs
  from compare_v2.forecast_emissions e
  where e.emission_id = v_base.emission_id;
  if not found
    or v_outputs->>'wave2a_registry_version' is distinct from 'compare_v2_wave2a_fouls_selector_v1'
    or v_outputs->'wave2a_serving_allowlist' is distinct from '["fouls"]'::jsonb
    or jsonb_typeof(v_outputs->'wave2a_selectors') is distinct from 'array'
    or jsonb_array_length(v_outputs->'wave2a_selectors') <> 1 then
    return;
  end if;

  v_selector := v_outputs->'wave2a_selectors'->0;
  v_value := v_selector->'value';
  if v_selector->>'selector_id' is distinct from 'fouls'
    or v_selector->>'family' is distinct from 'FOULS_FT'
    or v_selector->>'period' is distinct from 'FT'
    or v_selector->>'scope' is distinct from 'match'
    or v_selector->>'computation_status' is distinct from 'COMPUTED'
    or v_selector->>'product_status' is distinct from 'READY'
    or v_selector->>'derivation_contract' is distinct from 'compare_v2_wave2a_fouls_selector_v1'
    or v_selector->>'line_contract_id' is distinct from 'fouls_ft_dynamic_half_line_v1'
    or v_selector->>'serving_allowlist_sha256' is distinct from '370089ec4ce054611923cd18cba984c0264e135c410231f27876c8236fd37974'
    or v_selector->>'holdout_certification_sha256' is distinct from '692ff4460cdd75185f3b67b281452a0c5f49682bd001ed79a88a9360fc3a4224'
    or v_selector->>'post_holdout_split_sha256' is distinct from '7de05535f99abe1d9f83214f5f6540c423bd6cbe916622e47f409e246993a2b9'
    or v_selector->>'feature_snapshot_id' is distinct from v_base.feature_snapshot_id
    or v_selector->>'universe_version' is distinct from v_base.universe_version
    or v_selector->>'fixture_id' is distinct from p_fixture_id::text
    or coalesce(v_selector->>'provenance_hash','') !~ '^[0-9a-f]{64}$'
    or jsonb_typeof(v_value) is distinct from 'object'
    or v_value->>'engine_id' is distinct from 'fouls_ft_nb_deployment_v1'
    or v_value->>'package_hash' is distinct from '009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845'
    or jsonb_typeof(v_value->'expected') is distinct from 'object'
    or jsonb_typeof(v_value->'distribution'->'total_pmf') is distinct from 'array' then
    return;
  end if;

  v_home := (v_value->'expected'->>'home')::numeric;
  v_away := (v_value->'expected'->>'away')::numeric;
  v_total := (v_value->'expected'->>'total')::numeric;
  v_line := (v_value->>'dynamic_line')::numeric;
  if v_home < 0 or v_away < 0 or v_total < 0
    or abs(v_total - (v_home + v_away)) > 0.000000001
    or v_line <> greatest(0.5, floor(v_home + v_away) + 0.5)
    or (v_selector->>'line')::numeric <> v_line then
    return;
  end if;

  select coalesce(sum(p::numeric),0),
         coalesce(sum(p::numeric) filter (where ordinality - 1 > v_line),0),
         coalesce(sum(p::numeric) filter (where ordinality - 1 <= v_line),0)
    into v_mass,v_over,v_under
  from jsonb_array_elements_text(v_value->'distribution'->'total_pmf')
    with ordinality as pmf(p,ordinality);
  if abs(v_mass - 1) > 0.000000001
    or v_over < 0 or v_under < 0
    or abs(v_over + v_under - 1) > 0.000000001 then
    return;
  end if;

  v_markets := v_base.markets || jsonb_build_object('fouls',jsonb_build_object(
    'selector_id','fouls','family','FOULS_FT','period','FT','scope','match','status','READY',
    'provenance_hash',v_selector->>'provenance_hash',
    'package_hash',v_value->>'package_hash',
    'expected_home',v_home,'expected_away',v_away,'expected_total',v_total,
    'line',v_line,'over_percent',v_over * 100,'under_percent',v_under * 100
  ));
  select count(*) into v_market_count from jsonb_object_keys(v_markets);
  if v_market_count <> 17
    or not (v_markets ? 'fouls')
    or v_markets ?| array['shots','shots_on_target','shotsTotal','shotsOnTarget','corners','saves','offsides']
    or jsonb_path_exists(v_markets,'$.** ? (@ == null)') then
    return;
  end if;

  fixture_id := v_base.fixture_id;
  emission_id := v_base.emission_id;
  emitted_at := v_base.emitted_at;
  feature_snapshot_id := v_base.feature_snapshot_id;
  source_revision_set_hash := v_base.source_revision_set_hash;
  deployment_manifest_hash := v_base.deployment_manifest_hash;
  deployment_manifest_internal_hash := v_base.deployment_manifest_internal_hash;
  selector_registry_hash := v_base.selector_registry_hash;
  source_dependency_manifest_hash := v_base.source_dependency_manifest_hash;
  universe_version := v_base.universe_version;
  provenance_root_hash := v_base.provenance_root_hash;
  serving_contract_version := '3.0.0';
  readiness := 'READY';
  markets := v_markets;
  return next;
end
$function$;

create function compare_v2.producer_persist_emission_v3(
  p_claim_attempt_id uuid,p_selector_outputs jsonb,p_selector_status_summary jsonb,
  p_availability_notes jsonb,p_provenance_root_hash text
) returns uuid
language plpgsql volatile security definer set search_path='' as $function$
declare
  v_pa compare_v2.producer_claim_attempts%rowtype;
  v_claim compare_v2.producer_claims%rowtype;
  v_attempt compare_v2.forecast_inference_attempts%rowtype;
  v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
  v_release compare_v2.producer_releases%rowtype;
  v_emission uuid;
  v_kickoff timestamptz;
  v_ready integer;
  v_unique integer;
  v_wave1_ready integer;
  v_wave1_unique integer;
  v_wave2a_ready integer;
  v_wave2a_unique integer;
  v_markets jsonb;
  v_market_count integer;
begin
  if jsonb_typeof(p_selector_outputs)<>'object'
    or jsonb_typeof(p_selector_outputs->'selectors')<>'array'
    or jsonb_array_length(p_selector_outputs->'selectors')<>59
    or p_selector_outputs->>'wave1_registry_version' is distinct from 'compare_v2_wave1_selector_v1'
    or jsonb_typeof(p_selector_outputs->'wave1_selectors') is distinct from 'array'
    or jsonb_array_length(p_selector_outputs->'wave1_selectors')<>8
    or p_selector_outputs->>'wave2a_registry_version' is distinct from 'compare_v2_wave2a_fouls_selector_v1'
    or p_selector_outputs->'wave2a_serving_allowlist' is distinct from '["fouls"]'::jsonb
    or jsonb_typeof(p_selector_outputs->'wave2a_selectors') is distinct from 'array'
    or jsonb_array_length(p_selector_outputs->'wave2a_selectors')<>1
    or jsonb_typeof(p_selector_status_summary)<>'object'
    or jsonb_typeof(p_availability_notes)<>'array'
    or coalesce(p_provenance_root_hash,'')!~'^[0-9a-f]{64}$' then
    raise exception using errcode='22023',message='compare_v2: Wave 2A producer emission payload is invalid';
  end if;

  select count(distinct selector->>'selector_id') into v_unique
  from jsonb_array_elements(p_selector_outputs->'selectors') selector;
  select count(*) into v_ready
  from jsonb_array_elements(p_selector_outputs->'selectors') selector
  where selector->>'selector_id' in (
    'btts','uo_match','uo_team','multigol_match','multigol_team','possession','tackles','c22_2t_1x2_uo'
  ) and selector->>'computation_status'='COMPUTED' and selector->>'product_status'='READY';
  if v_unique<>59 or v_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: Wave 1 base output is incomplete';
  end if;

  select count(distinct selector->>'selector_id'),count(*) filter (
    where selector->>'selector_id' in (
      'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
      'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under'
    ) and selector->>'computation_status'='COMPUTED'
      and selector->>'product_status'='READY'
      and selector->>'derivation_contract'='compare_v2_wave1_selector_v1'
      and jsonb_typeof(selector->'value')='object'
  ) into v_wave1_unique,v_wave1_ready
  from jsonb_array_elements(p_selector_outputs->'wave1_selectors') selector;
  if v_wave1_unique<>8 or v_wave1_ready<>8 then
    raise exception using errcode='22023',message='compare_v2: incomplete Wave 1 selector output';
  end if;

  select count(distinct selector->>'selector_id'),count(*) filter (
    where selector->>'selector_id'='fouls'
      and selector->>'family'='FOULS_FT'
      and selector->>'computation_status'='COMPUTED'
      and selector->>'product_status'='READY'
      and selector->>'derivation_contract'='compare_v2_wave2a_fouls_selector_v1'
      and selector->>'serving_allowlist_sha256'='370089ec4ce054611923cd18cba984c0264e135c410231f27876c8236fd37974'
      and selector->'value'->>'package_hash'='009a6fd9d3cc7f06777e18194a637f4554ccb09b4a16c9bdfaeb5d6f7faa1845'
  ) into v_wave2a_unique,v_wave2a_ready
  from jsonb_array_elements(p_selector_outputs->'wave2a_selectors') selector;
  if v_wave2a_unique<>1 or v_wave2a_ready<>1
    or exists (
      select 1 from jsonb_array_elements(p_selector_outputs->'wave2a_selectors') selector
      where selector->>'selector_id' in ('shotsTotal','shotsOnTarget','corners','saves','offsides')
    ) then
    raise exception using errcode='22023',message='compare_v2: Wave 2A serving allowlist violation';
  end if;

  select * into v_pa
  from compare_v2.producer_claim_attempts
  where claim_attempt_id=p_claim_attempt_id for update;
  select * into v_claim
  from compare_v2.producer_claims
  where producer_claim_id=v_pa.producer_claim_id for update;
  if not found or v_pa.state<>'SCORER_SUCCEEDED' or v_claim.state<>'RUNNING'
    or v_claim.current_claim_attempt_id<>v_pa.claim_attempt_id then
    raise exception using errcode='55000',message='compare_v2: producer emission attempt is not authorized';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:producer_fixture:'||v_claim.fixture_id::text,0));
  select * into strict v_attempt
  from compare_v2.forecast_inference_attempts where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_source
  from compare_v2.forecast_inference_attempt_source_sets where attempt_id=v_pa.forecast_attempt_id;
  select * into strict v_release
  from compare_v2.producer_releases where producer_release_id=v_claim.producer_release_id;
  if v_release.producer_release_id <> 'compare_v2_producer_1_2_0'
    or v_release.app_release_key <> 'compare_v2_app_v3'
    or v_release.package_manifest_sha256 <> '568c4549949eb062207d18644ac5a5f958f6346bacdcb721d1c9240ef21884b0' then
    raise exception using errcode='22023',message='compare_v2: Wave 2A release identity mismatch';
  end if;
  select event_time into v_kickoff
  from compare_v2.availability_ledger where id=v_claim.schedule_ledger_id;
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
  insert into compare_v2.forecast_emission_events(emission_id,event_type)
  values(v_emission,'created');
  insert into compare_v2.forecast_emission_feature_lineage(emission_id,feature_key,source_revision_set_hash)
  values(v_emission,'compare_v2:producer_feature_snapshot_root',v_source.source_revision_set_hash);

  insert into compare_v2.forecast_emission_events(emission_id,event_type,reason)
  select e.emission_id,'invalidated','superseded_by:'||v_emission::text
  from compare_v2.forecast_emissions e
  join compare_v2.producer_claims previous_claim
    on previous_claim.emission_id=e.emission_id
   and previous_claim.producer_release_id in (
     'compare_v2_producer_1_0_0','compare_v2_producer_1_1_0',
     'compare_v2_producer_1_1_1','compare_v2_producer_1_2_0'
   )
  join lateral (
    select ev.event_type from compare_v2.forecast_emission_events ev
    where ev.emission_id=e.emission_id order by ev.recorded_at desc,ev.id desc limit 1
  ) lifecycle on lifecycle.event_type='created'
  where e.emission_id<>v_emission and e.fixture_id=v_claim.fixture_id;

  select projected.markets into v_markets
  from public.get_compare_v2_fixture_payload_v3(v_claim.fixture_id) projected
  where projected.emission_id=v_emission and projected.readiness='READY';
  select count(*) into v_market_count from jsonb_object_keys(coalesce(v_markets,'{}'::jsonb));
  if not found or v_market_count<>17 or not (v_markets ? 'fouls')
    or v_markets ?| array['shots','shots_on_target','shotsTotal','shotsOnTarget','corners','saves','offsides']
    or jsonb_path_exists(v_markets,'$.** ? (@ == null)') then
    raise exception using errcode='22023',message='compare_v2: Wave 2A emission fails the app serving contract';
  end if;

  update compare_v2.producer_claim_attempts
  set state='SUCCEEDED',finished_at=clock_timestamp()
  where claim_attempt_id=p_claim_attempt_id;
  update compare_v2.producer_claims
  set state='SUCCEEDED',emission_id=v_emission,lease_expires_at=null,completed_at=clock_timestamp()
  where producer_claim_id=v_claim.producer_claim_id;
  return v_emission;
end
$function$;

revoke all on function public.get_compare_v2_fixture_payload_v3(integer)
  from public,anon,authenticated,service_role;
grant execute on function public.get_compare_v2_fixture_payload_v3(integer)
  to authenticated;
revoke all on function compare_v2.producer_persist_emission_v3(uuid,jsonb,jsonb,jsonb,text)
  from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_persist_emission_v3(uuid,jsonb,jsonb,jsonb,text)
  to compare_v2_producer_runtime;

reset role;
commit;
