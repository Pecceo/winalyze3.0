\set ON_ERROR_STOP on

grant usage,create on schema compare_v2 to winai_function_owner;
grant usage,create on schema public to winai_function_owner;
grant usage on schema extensions to winai_function_owner;
grant usage on schema compare_v2 to compare_v2_producer_runtime;
grant select on compare_v2.producer_releases,compare_v2.app_serving_releases,
  compare_v2.availability_ledger,compare_v2.availability_revision_events,
  compare_v2.availability_source_sets,compare_v2.availability_source_set_members
to winai_function_owner;
grant select,insert,update on compare_v2.producer_batches,compare_v2.producer_claims,
  compare_v2.producer_claim_attempts to winai_function_owner;
grant select,insert on compare_v2.availability_source_sets,compare_v2.availability_source_set_members,
  compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets,
  compare_v2.forecast_emissions,compare_v2.forecast_emission_events,
  compare_v2.forecast_emission_feature_lineage to winai_function_owner;
grant usage,select on sequence compare_v2.forecast_emission_events_id_seq to winai_function_owner;

alter function compare_v2.producer_begin_batch(text,text) owner to winai_function_owner;
alter function compare_v2.producer_claim_next(uuid) owner to winai_function_owner;
alter function compare_v2.producer_read_attempt(uuid) owner to winai_function_owner;
alter function compare_v2.producer_read_frozen_source_rows(uuid) owner to winai_function_owner;
alter function compare_v2.producer_bind_feature_snapshot(uuid,text) owner to winai_function_owner;
alter function compare_v2.producer_record_scorer_success(uuid) owner to winai_function_owner;
alter function compare_v2.producer_persist_emission(uuid,jsonb,jsonb,jsonb,text) owner to winai_function_owner;
alter function compare_v2.producer_finalize_failure(uuid,text,boolean) owner to winai_function_owner;
alter function compare_v2.producer_close_batch(uuid,text) owner to winai_function_owner;
alter function public.get_compare_v2_fixture_payload(integer) owner to winai_function_owner;

-- The disposable schema is restored without ACLs so that absent production
-- roles cannot broaden the restore. Re-establish the production deny-by-default
-- function boundary before granting the producer's finite API below.
revoke execute on all functions in schema compare_v2 from public;
grant execute on all functions in schema compare_v2 to winai_function_owner;
revoke all on function compare_v2.producer_begin_batch(text,text),compare_v2.producer_claim_next(uuid),
  compare_v2.producer_read_attempt(uuid),compare_v2.producer_read_frozen_source_rows(uuid),
  compare_v2.producer_bind_feature_snapshot(uuid,text),compare_v2.producer_record_scorer_success(uuid),
  compare_v2.producer_persist_emission(uuid,jsonb,jsonb,jsonb,text),
  compare_v2.producer_finalize_failure(uuid,text,boolean),compare_v2.producer_close_batch(uuid,text)
from public,anon,authenticated,service_role,compare_v2_producer_runner_login;
grant execute on function compare_v2.producer_begin_batch(text,text),compare_v2.producer_claim_next(uuid),
  compare_v2.producer_read_attempt(uuid),compare_v2.producer_read_frozen_source_rows(uuid),
  compare_v2.producer_bind_feature_snapshot(uuid,text),compare_v2.producer_record_scorer_success(uuid),
  compare_v2.producer_persist_emission(uuid,jsonb,jsonb,jsonb,text),
  compare_v2.producer_finalize_failure(uuid,text,boolean),compare_v2.producer_close_batch(uuid,text)
to compare_v2_producer_runtime;
revoke all on table compare_v2.producer_releases,compare_v2.producer_batches,
  compare_v2.producer_claims,compare_v2.producer_claim_attempts,
  compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets,
  compare_v2.forecast_emissions,compare_v2.forecast_emission_events,
  compare_v2.forecast_emission_feature_lineage,compare_v2.app_serving_releases
from compare_v2_producer_runtime,compare_v2_producer_runner_login;
revoke create on schema public,compare_v2 from compare_v2_producer_runtime,compare_v2_producer_runner_login;

grant select(release_key,serving_contract_version,deployment_manifest_hash,
  deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,universe_version)
on compare_v2.app_serving_releases to winai_function_owner;
grant select(emission_id,fixture_id,forecast_emitted_at,feature_snapshot_id,source_revision_set_hash,
  deployment_manifest_hash,deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,universe_version,availability_status,attempt_id,
  provenance_root_hash,selector_outputs)
on compare_v2.forecast_emissions to winai_function_owner;
grant select(id,emission_id,event_type,recorded_at)
on compare_v2.forecast_emission_events to winai_function_owner;

insert into compare_v2.availability_ledger_epoch(singleton) values(true);
insert into compare_v2.source_contracts(relation_name,classification,rationale) values
  ('public.fixtures','allowed_raw','Disposable certification fixture facts.'),
  ('public.match_statistics','allowed_raw','Disposable certification statistic facts.');

insert into compare_v2.app_serving_releases(
  release_key,serving_contract_version,deployment_manifest_hash,
  deployment_manifest_internal_hash,selector_registry_hash,
  source_dependency_manifest_hash,universe_version
) values (
  'compare_v2_app_v1','1.0.0',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'future_winalyze_v1_excludes_27_390_486_609'
);
insert into compare_v2.producer_releases(
  producer_release_id,app_release_key,package_manifest_sha256,deployment_manifest_hash,
  deployment_manifest_internal_hash,selector_registry_hash,source_dependency_manifest_hash,
  bridge_provenance_hash,universe_version,lookahead,max_attempts_per_cycle,max_claims_per_batch
) values (
  'compare_v2_producer_1_0_0','compare_v2_app_v1',
  '21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f',
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  'e6c8a62c90cffb9ab02bf4e4122c669e9de79b201c654ba3867f431482b3961d',
  'future_winalyze_v1_excludes_27_390_486_609',interval '7 days',3,20
);

do $seed$
declare
  v_now timestamptz:=clock_timestamp();
  v_history_kickoff timestamptz:=v_now-interval '10 days';
  v_history_event timestamptz:=v_now-interval '9 days';
  v_target_kickoff timestamptz:=v_now+interval '1 day';
  v_payload jsonb;
  v_ledger_id bigint;
  v_hash text;
begin
  insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status,score_home,score_away,ht_home,ht_away)
  values
    (990101,100,2026,1011,1012,v_history_kickoff,'FT',2,1,1,0),
    (990102,100,2026,1021,1022,v_target_kickoff,'NS',null,null,null,null),
    (990103,100,2026,1031,1032,v_now+interval '8 days','NS',null,null,null,null),
    (990105,27,2026,1051,1052,v_now+interval '2 days','NS',null,null,null,null);

  v_payload:=jsonb_build_object(
    'fixture_id',990101,'league_id',100,'season_id',2026,'home_team_id',1011,'away_team_id',1012,
    'kickoff_at',v_history_kickoff,'status','FT','score_home',2,'score_away',1,
    'score_semantics','REGULATION_90_FROM_2ND_HALF','score_snapshot_contract_version','1',
    'ht_home',1,'ht_away',0,'ft_90_home',2,'ft_90_away',1
  );
  v_hash:=compare_v2.canonical_jsonb_sha256(v_payload);
  insert into compare_v2.availability_ledger(
    source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
    availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
    first_available_at,valid_from,payload,payload_hash
  ) values ('fixture_result','public.fixtures','fixture:990101','result-v1','certified',
    'live_system_observation','observed_event',v_history_event,'lower_bound','LIVE',v_now,v_now,v_payload,v_hash)
  returning id into v_ledger_id;
  insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) values(v_ledger_id,'submitted',v_hash);
  insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) values(v_ledger_id,'certified',v_hash);

  v_payload:=jsonb_build_object(
    'fixture_id',990101,'league_id',100,'season_id',2026,'home_team_id',1011,'away_team_id',1012,
    'kickoff_at',v_history_kickoff,'status','FT','metric_schema_version','1.0.0','ingestion_mode','LIVE',
    'statistics',jsonb_build_object(
      'shots_home',10,'shots_away',9,'shots_on_target_home',4,'shots_on_target_away',3,
      'corners_home',5,'corners_away',4,'fouls_home',11,'fouls_away',12,
      'yellow_cards_home',2,'yellow_cards_away',3,'red_cards_home',0,'red_cards_away',0,
      'possession_home',54,'possession_away',46,'saves_home',2,'saves_away',2,
      'tackles_home',14,'tackles_away',15,'offsides_home',2,'offsides_away',1
    ),'coverage',jsonb_build_object('all',true)
  );
  v_hash:=compare_v2.canonical_jsonb_sha256(v_payload);
  insert into compare_v2.availability_ledger(
    source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
    availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
    first_available_at,valid_from,payload,payload_hash
  ) values ('fixture_statistics_ft','public.match_statistics','fixture:990101','stats-v1','certified',
    'live_system_observation','observed_event',v_history_event,'lower_bound','LIVE',v_now,v_now,v_payload,v_hash)
  returning id into v_ledger_id;
  insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) values(v_ledger_id,'submitted',v_hash);
  insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) values(v_ledger_id,'certified',v_hash);

  for v_payload in select value from jsonb_array_elements(jsonb_build_array(
    jsonb_build_object('fixture_id',990102,'league_id',100,'season_id',2026,'home_team_id',1021,'away_team_id',1022,'kickoff_at',v_target_kickoff),
    jsonb_build_object('fixture_id',990103,'league_id',100,'season_id',2026,'home_team_id',1031,'away_team_id',1032,'kickoff_at',v_now+interval '8 days'),
    jsonb_build_object('fixture_id',990105,'league_id',27,'season_id',2026,'home_team_id',1051,'away_team_id',1052,'kickoff_at',v_now+interval '2 days')
  ))
  loop
    v_hash:=compare_v2.canonical_jsonb_sha256(v_payload);
    insert into compare_v2.availability_ledger(
      source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
      availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
      first_available_at,valid_from,payload,payload_hash
    ) values ('fixture_schedule','public.fixtures','fixture:'||(v_payload->>'fixture_id'),'schedule-v1','certified',
      'live_system_observation','future_knowledge',(v_payload->>'kickoff_at')::timestamptz,'scheduled','LIVE',v_now,v_now,v_payload,v_hash)
    returning id into v_ledger_id;
    insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) values(v_ledger_id,'submitted',v_hash);
    insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) values(v_ledger_id,'certified',v_hash);
  end loop;
end
$seed$;
