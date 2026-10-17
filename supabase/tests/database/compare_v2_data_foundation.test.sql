begin;
select plan(26);

select ok(exists(select 1 from compare_v2.availability_ledger_epoch),'ledger epoch is persisted');
select ok(not has_schema_privilege('authenticated','compare_v2','USAGE') and has_schema_privilege('service_role','compare_v2','USAGE'),'private schema remains server-owned');
select lives_ok($$ select compare_v2.assert_source_allowed('public.fixtures') $$,'raw fixture contract is allowed');
select throws_ok($$ select compare_v2.assert_source_allowed('public.prediction_ai') $$,'22023','compare_v2: denied source relation public.prediction_ai','legacy prediction source is denied');
select is(compare_v2.canonical_jsonb_sha256('{"b":2,"a":1}'::jsonb),compare_v2.canonical_jsonb_sha256('{"a":1,"b":2}'::jsonb),'canonical JSON hash is key-order independent');

select throws_ok($$
 with p as (select jsonb_build_object('fixture_id',710001,'league_id',1,'season_id',1,'home_team_id',10,'away_team_id',11,'kickoff_at','2020-01-02T18:00:00Z','availability_receipt',jsonb_build_object('claimed','archive')) payload)
 insert into compare_v2.availability_ledger(source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,availability_certification_basis,source_receipt_hash,temporal_kind,event_time,first_available_at,valid_from,payload,payload_hash)
 select 'fixture_schedule','public.fixtures','fixture:710001','self-attested-archive','certified','externally_attested_archive',compare_v2.canonical_jsonb_sha256(payload->'availability_receipt'),'future_knowledge','2020-01-02T18:00:00Z','2020-01-01T12:00:00Z','2020-01-01T12:00:00Z',payload,compare_v2.canonical_jsonb_sha256(payload) from p
 $$,'22023','compare_v2.availability_ledger: certified revisions currently require live_system_observation','self-attested historical archive cannot become certified');
select throws_ok($$
 with p as (select jsonb_build_object('fixture_id',710002,'league_id',1,'season_id',1,'home_team_id',10,'away_team_id',11,'kickoff_at','2020-01-02T18:00:00Z') payload)
 insert into compare_v2.availability_ledger(source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,availability_certification_basis,temporal_kind,event_time,first_available_at,valid_from,payload,payload_hash)
 select 'fixture_schedule','public.fixtures','fixture:710002','certified-backfill','certified','historical_backfill_unverified','future_knowledge','2020-01-02T18:00:00Z','2020-01-01T12:00:00Z','2020-01-01T12:00:00Z',payload,compare_v2.canonical_jsonb_sha256(payload) from p
 $$,'22023','compare_v2.availability_ledger: certified revisions currently require live_system_observation','historical backfill cannot be inserted as certified');
with p as (select jsonb_build_object('fixture_id',710003,'league_id',1,'season_id',1,'home_team_id',10,'away_team_id',11,'kickoff_at','2020-01-02T18:00:00Z') payload)
insert into compare_v2.availability_ledger(source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,availability_certification_basis,attestation_type,attestation_reference,attestation_verifier,temporal_kind,event_time,first_available_at,valid_from,payload,payload_hash)
select 'fixture_schedule','public.fixtures','fixture:710003','attested-archive','research_only','externally_attested_archive','provider_signed_export','archive://provider/710003','server_verifier_pending','future_knowledge','2020-01-02T18:00:00Z','2020-01-01T12:00:00Z','2020-01-01T12:00:00Z',payload,compare_v2.canonical_jsonb_sha256(payload) from p;
select is((select source_quality_state from compare_v2.availability_ledger where source_revision_id='attested-archive'),'research_only','attested archive remains research_only until a verifier is implemented');

with rows as (
 select 'fixture_schedule'::text source_type,'fixture:710100'::text entity,'sports-schedule'::text revision,'future_knowledge'::text temporal_kind,'2020-02-10T18:00:00Z'::timestamptz event_time,'2020-02-01T12:00:00Z'::timestamptz first_available_at,jsonb_build_object('fixture_id',710100,'league_id',77,'season_id',88,'home_team_id',100,'away_team_id',200,'kickoff_at','2020-02-10T18:00:00Z') payload
 union all select 'fixture_result','fixture:710001','sports-result','observed_event','2020-02-01T20:00:00Z','2020-02-01T20:01:00Z',jsonb_build_object('fixture_id',710001,'league_id',77,'season_id',88,'home_team_id',100,'away_team_id',300,'kickoff_at','2020-02-01T18:00:00Z','status','FT','score_home',2,'score_away',1,'score_semantics','REGULATION_90')
)
insert into compare_v2.availability_ledger(source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,availability_certification_basis,temporal_kind,event_time,first_available_at,valid_from,payload,payload_hash)
select source_type,'public.fixtures',entity,revision,'research_only','historical_backfill_unverified',temporal_kind,event_time,first_available_at,first_available_at,payload,compare_v2.canonical_jsonb_sha256(payload) from rows;
select is((select league_matches from compare_v2.build_goal_1x2_sports_time_snapshot(710100)),1,'sports-time builder can use historical research facts');
select throws_ok($$ select * from compare_v2.build_goal_1x2_feature_snapshot(710100,'2020-02-02T12:00:00Z','goal_1x2_point_in_time','1.0.0',clock_timestamp()) $$,'22023','compare_v2.build_goal_1x2_feature_snapshot: no certified target schedule revision','availability-certified builder rejects historical research target');
select ok(not has_function_privilege('authenticated','compare_v2.build_goal_1x2_sports_time_snapshot(integer)'::regprocedure,'EXECUTE'),'sports-time builder is not client-accessible');

with base as (select clock_timestamp() n), p as (
 select jsonb_build_object('fixture_id',710200,'league_id',99,'season_id',100,'home_team_id',1000,'away_team_id',2000,'kickoff_at',(n+interval '2 days')::text) payload,n from base
)
insert into compare_v2.availability_ledger(source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,availability_certification_basis,temporal_kind,event_time,first_available_at,valid_from,payload,payload_hash)
select 'fixture_schedule','public.fixtures','fixture:710200','live-schedule','certified','live_system_observation','future_knowledge',n+interval '2 days',n,n,payload,compare_v2.canonical_jsonb_sha256(payload) from p;
select ok((select first_available_at=ingested_at and provider_first_available_at<first_available_at and valid_from=ingested_at from compare_v2.availability_ledger where source_revision_id='live-schedule'),'live first_available_at and validity are DB-owned; provider time is non-certifying evidence');
insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) select id,'submitted',payload_hash from compare_v2.availability_ledger where source_revision_id='live-schedule';
insert into compare_v2.availability_revision_events(ledger_id,event_type,event_at,payload_hash) select id,'certified','2000-01-01T00:00:00Z',payload_hash from compare_v2.availability_ledger where source_revision_id='live-schedule';
select ok((select event_at >= recorded_at-interval '1 second' from compare_v2.availability_revision_events where ledger_id=(select id from compare_v2.availability_ledger where source_revision_id='live-schedule') and event_type='certified'),'live lifecycle event time is DB-owned despite caller spoofing');
select is((select count(*)::integer from compare_v2.build_goal_1x2_feature_snapshot(710200,clock_timestamp()+interval '1 day')),1,'availability-certified builder returns one prospective row');
select is((select league_matches from compare_v2.build_goal_1x2_feature_snapshot(710200,clock_timestamp()+interval '1 day')),0,'prospective certified slice has zero history before live capture');
select is((select source_revision_count from compare_v2.build_goal_1x2_feature_snapshot(710200,clock_timestamp()+interval '1 day')),1,'zero-history certified provenance contains live target schedule');
select is((select source_revision_set->0->>'source_revision_id' from compare_v2.build_goal_1x2_feature_snapshot(710200,clock_timestamp()+interval '1 day')),'live-schedule','certified provenance uses the live revision');
select is(compare_v2.availability_revision_is_certified((select id from compare_v2.availability_ledger where source_revision_id='live-schedule'),clock_timestamp()+interval '1 day'),true,'only live observation enters certified lifecycle');
select throws_ok($$ insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash) select id,'submitted',payload_hash from compare_v2.availability_ledger where source_revision_id='live-schedule' $$,'22023','compare_v2: certified revision can only be invalidated','lifecycle duplicate transition is serialized');
select is((select label_eligible from compare_v2.resolve_goal_ft_90_label('FT',2,1,'REGULATION_90')),true,'GOAL_FT_90 regulation label remains valid');
select is((select label_eligible from compare_v2.resolve_goal_ft_90_label('AET',2,1,'INCLUDES_EXTRA_TIME')),false,'extra-time aggregate remains excluded');
select ok((select relrowsecurity from pg_class where oid='compare_v2.availability_ledger'::regclass),'ledger RLS remains enabled');
select throws_ok($$ update compare_v2.availability_ledger_epoch set started_at=clock_timestamp() $$,'P0001','compare_v2: availability_ledger_epoch is append-only','ledger epoch update is rejected');
select throws_ok($$ delete from compare_v2.availability_ledger_epoch $$,'P0001','compare_v2: availability_ledger_epoch is append-only','ledger epoch delete is rejected');
select ok(not exists(select 1 from information_schema.columns where table_schema='compare_v2' and table_name='feature_registry' and column_name='status'),'definitions retain separate immutable lifecycle');
select ok(exists(select 1 from compare_v2.definition_lifecycle_events where definition_kind='feature' and definition_key='goal_1x2_point_in_time' and semantic_version='1.0.0' and event_type='approved'),'feature approval is recorded separately');
select * from finish();
rollback;
