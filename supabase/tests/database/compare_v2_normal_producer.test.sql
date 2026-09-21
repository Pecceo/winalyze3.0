begin;

create extension if not exists pgtap with schema extensions;
select plan(57);

select has_table('compare_v2','producer_claims','normal producer claims are separate from bounded claims');
select has_function('compare_v2','producer_claim_next',array['uuid'],'atomic producer claim RPC exists');
select function_privs_are('compare_v2','producer_claim_next',array['uuid'],'compare_v2_producer_runtime',array['EXECUTE'],'producer capability can claim');
select function_privs_are('compare_v2','producer_claim_next',array['uuid'],'compare_v2_shadow_runtime',array[]::text[],'bounded runtime cannot claim producer work');
select ok(not has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_release_immutable_guard()','EXECUTE'),'producer login cannot execute release guard directly or through PUBLIC');
select ok(not has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_batch_update_guard()','EXECUTE'),'producer login cannot execute batch guard directly or through PUBLIC');
select ok(not has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_claim_update_guard()','EXECUTE'),'producer login cannot execute claim guard directly or through PUBLIC');
select ok(not has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_claim_attempt_update_guard()','EXECUTE'),'producer login cannot execute attempt guard directly or through PUBLIC');
select ok(not has_table_privilege('compare_v2_producer_runner_login','compare_v2.forecast_emissions','INSERT'),'producer login has no direct emission write');
select ok(not has_function_privilege('compare_v2_producer_runner_login','compare_v2.prepare_bounded_shadow_run(jsonb,jsonb)','EXECUTE'),'producer login cannot prepare bounded runs');
select ok(not has_function_privilege('compare_v2_producer_runner_login','compare_v2.resume_bounded_shadow_run(uuid,jsonb)','EXECUTE'),'producer login cannot resume bounded runs');
select ok(not (select rolbypassrls or rolsuper or rolcreaterole or rolcreatedb from pg_roles where rolname='compare_v2_producer_runner_login'),'producer login has no administrative capability');

set local session_replication_role=replica;

insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status)
values
  (990001,100,2026,10,11,clock_timestamp()-interval '10 days','FT'),
  (990010,100,2026,12,13,clock_timestamp()+interval '1 day','NS'),
  (990011,100,2026,14,15,clock_timestamp()+interval '8 days','NS'),
  (990012,100,2026,16,17,clock_timestamp()-interval '1 hour','NS'),
  (990014,27,2026,18,19,clock_timestamp()+interval '2 days','NS');

with rows(id,source_type,entity,revision,event_time,payload) as (
  values
  (980001::bigint,'fixture_result','fixture:990001','result-v1',clock_timestamp()-interval '9 days',
    jsonb_build_object('fixture_id',990001,'league_id',100,'season_id',2026,'home_team_id',10,'away_team_id',11,
      'kickoff_at',clock_timestamp()-interval '10 days','status','FT','score_home',2,'score_away',1,
      'score_semantics','REGULATION_90_FROM_2ND_HALF','ht_home',1,'ht_away',0,'ft_90_home',2,'ft_90_away',1)),
  (980002::bigint,'fixture_statistics_ft','fixture:990001','stats-v1',clock_timestamp()-interval '9 days',
    jsonb_build_object('fixture_id',990001,'league_id',100,'season_id',2026,'home_team_id',10,'away_team_id',11,
      'kickoff_at',clock_timestamp()-interval '10 days','status','FT','metric_schema_version','1.0.0','ingestion_mode','LIVE',
      'statistics',jsonb_build_object('shots_home',10,'shots_away',9),'coverage','{}'::jsonb)),
  (980010::bigint,'fixture_schedule','fixture:990010','schedule-v1',clock_timestamp()+interval '1 day',
    jsonb_build_object('fixture_id',990010,'league_id',100,'season_id',2026,'home_team_id',12,'away_team_id',13,'kickoff_at',clock_timestamp()+interval '1 day')),
  (980011::bigint,'fixture_schedule','fixture:990011','schedule-v1',clock_timestamp()+interval '8 days',
    jsonb_build_object('fixture_id',990011,'league_id',100,'season_id',2026,'home_team_id',14,'away_team_id',15,'kickoff_at',clock_timestamp()+interval '8 days')),
  (980012::bigint,'fixture_schedule','fixture:990012','schedule-v1',clock_timestamp()-interval '1 hour',
    jsonb_build_object('fixture_id',990012,'league_id',100,'season_id',2026,'home_team_id',16,'away_team_id',17,'kickoff_at',clock_timestamp()-interval '1 hour')),
  (980014::bigint,'fixture_schedule','fixture:990014','schedule-v1',clock_timestamp()+interval '2 days',
    jsonb_build_object('fixture_id',990014,'league_id',27,'season_id',2026,'home_team_id',18,'away_team_id',19,'kickoff_at',clock_timestamp()+interval '2 days'))
)
insert into compare_v2.availability_ledger(
  id,source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
  availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
  first_available_at,ingested_at,valid_from,payload,payload_hash
) overriding system value
select id,source_type,case when source_type='fixture_statistics_ft' then 'public.match_statistics' else 'public.fixtures' end,
  entity,revision,'certified','live_system_observation',
  case when source_type='fixture_schedule' then 'future_knowledge' else 'observed_event' end,
  event_time,case when source_type='fixture_schedule' then 'scheduled' else 'exact' end,'LIVE',
  case when source_type='fixture_schedule' then event_time-interval '1 day' else clock_timestamp()-interval '1 minute' end,
  case when source_type='fixture_schedule' then event_time-interval '1 day' else clock_timestamp()-interval '1 minute' end,
  case when source_type='fixture_schedule' then event_time-interval '1 day' else clock_timestamp()-interval '1 minute' end,
  payload,compare_v2.canonical_jsonb_sha256(payload)
from rows;

insert into compare_v2.availability_revision_events(id,ledger_id,event_type,event_at,recorded_at,payload_hash)
overriding system value
select id*10+step,id,event_type,clock_timestamp()-interval '30 seconds',clock_timestamp()-interval '30 seconds',payload_hash
from compare_v2.availability_ledger l
cross join (values(1,'submitted'),(2,'certified')) event(step,event_type)
where l.id between 980001 and 980014;

set local session_replication_role=origin;

create temp table producer_test_state(
  label text primary key,batch_id uuid,claim jsonb,emission_id uuid,payload jsonb
) on commit drop;
grant all on producer_test_state to compare_v2_producer_runtime;
grant compare_v2_producer_runtime to postgres;

with ready(selector) as (
  values
    (jsonb_build_object('selector_id','btts','family','btts','period','FT','scope','match','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_object('yes',0.6,'no',0.4))),
    (jsonb_build_object('selector_id','uo_match','family','uo_match','period','FT','scope','match','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_object('0.5',jsonb_build_object('over',0.9,'under',0.1),'1.5',jsonb_build_object('over',0.8,'under',0.2),'2.5',jsonb_build_object('over',0.6,'under',0.4),'3.5',jsonb_build_object('over',0.3,'under',0.7),'4.5',jsonb_build_object('over',0.1,'under',0.9)))),
    (jsonb_build_object('selector_id','uo_team','family','uo_team','period','FT','scope','team','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_object('home',jsonb_build_object('0.5',jsonb_build_object('over',0.8,'under',0.2),'1.5',jsonb_build_object('over',0.6,'under',0.4),'2.5',jsonb_build_object('over',0.3,'under',0.7),'3.5',jsonb_build_object('over',0.1,'under',0.9),'4.5',jsonb_build_object('over',0.05,'under',0.95)),'away',jsonb_build_object('0.5',jsonb_build_object('over',0.7,'under',0.3),'1.5',jsonb_build_object('over',0.5,'under',0.5),'2.5',jsonb_build_object('over',0.2,'under',0.8),'3.5',jsonb_build_object('over',0.1,'under',0.9),'4.5',jsonb_build_object('over',0.02,'under',0.98))))),
    (jsonb_build_object('selector_id','multigol_match','family','multigol_match','period','FT','scope','match','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',(select jsonb_object_agg(r,0.5) from unnest(array['1-2','1-3','1-4','1-5','1-6','2-3','2-4','2-5','2-6','3-4','3-5','3-6','4-6','5-6']) r))),
    (jsonb_build_object('selector_id','multigol_team','family','multigol_team','period','FT','scope','team','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_object('home',(select jsonb_object_agg(r,0.5) from unnest(array['1-2','1-3','1-4','1-5','1-6','2-3','2-4','2-5','2-6','3-4','3-5','3-6','4-6','5-6']) r),'away',(select jsonb_object_agg(r,0.5) from unnest(array['1-2','1-3','1-4','1-5','1-6','2-3','2-4','2-5','2-6','3-4','3-5','3-6','4-6','5-6']) r)))),
    (jsonb_build_object('selector_id','possession','family','possession','period','FT','scope','match','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_object('home',55,'away',45))),
    (jsonb_build_object('selector_id','tackles','family','tackles','period','FT','scope','match','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_array(jsonb_build_object('expected',jsonb_build_object('home',10,'away',12,'total',22),'dynamic_line',21.5,'distribution',jsonb_build_object('total_pmf',to_jsonb(array_fill(0::numeric,array[21]) || array[0.25::numeric,0.75::numeric])))))),
    (jsonb_build_object('selector_id','c22_2t_1x2_uo','family','c22_2t_1x2_uo','period','H2','scope','match','computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('a',64),'value',jsonb_build_object('h2',jsonb_build_object('score_matrix','[[0.1,0.2,0],[0.1,0.2,0.1],[0,0.1,0.2]]'::jsonb))))
), filler(selector) as (
  select jsonb_build_object('selector_id','filler_'||n,'computation_status','SKIPPED','product_status','POLICY_BLOCKED')
  from generate_series(1,51)n
)
insert into producer_test_state(label,payload)
select 'payload',jsonb_build_object('selectors',jsonb_agg(selector order by selector->>'selector_id'))
from (select selector from ready union all select selector from filler) all_selectors;

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'batch-a',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='batch-a';
reset role;

select is((select (claim->>'fixture_id')::integer from producer_test_state where label='batch-a'),990010,'inside-horizon fixture is selected first');
select isnt((select (claim->>'fixture_id')::integer from producer_test_state where label='batch-a'),990011,'fixture beyond seven days is excluded');
select isnt((select (claim->>'fixture_id')::integer from producer_test_state where label='batch-a'),990012,'already-started fixture is excluded');
select isnt((select (claim->>'fixture_id')::integer from producer_test_state where label='batch-a'),990014,'outside product universe is excluded');
select is((select (claim->>'attempt_number')::integer from producer_test_state where label='batch-a'),1,'first cycle execution is attempt one');

set local role compare_v2_producer_runtime;
select compare_v2.producer_bind_feature_snapshot((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='batch-a'),repeat('a',64));
select compare_v2.producer_record_scorer_success((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='batch-a'));
update producer_test_state set emission_id=compare_v2.producer_persist_emission(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='batch-a'),
  (select payload from producer_test_state where label='payload'),'{}'::jsonb,'[]'::jsonb,repeat('b',64)
) where label='batch-a';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='batch-a'),'COMPLETED');
reset role;

select is((select state from compare_v2.producer_claims where fixture_id=990010),'SUCCEEDED','successful claim is terminal');
select is((select count(*)::integer from compare_v2.forecast_emissions where fixture_id=990010),1,'successful cycle creates one canonical emission');
select is((select count(*)::integer from compare_v2.forecast_emission_feature_lineage l join compare_v2.forecast_emissions e using(emission_id) where e.fixture_id=990010),1,'successful cycle creates lineage');

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'batch-same',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='batch-same';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='batch-same'),'COMPLETED');
reset role;
select is((select claim from producer_test_state where label='batch-same'),null::jsonb,'unchanged scheduler poll is idempotent');

set local session_replication_role=replica;
insert into compare_v2.availability_ledger(
  id,source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
  availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
  first_available_at,ingested_at,valid_from,payload,payload_hash
) overriding system value
select 980003,'fixture_statistics_ft','public.match_statistics','fixture:990001','stats-v2','certified',
  'live_system_observation','observed_event',clock_timestamp()-interval '9 days','exact','LIVE',
  clock_timestamp(),clock_timestamp(),clock_timestamp(),
  jsonb_build_object('fixture_id',990001,'league_id',100,'season_id',2026,'home_team_id',10,'away_team_id',11,
    'kickoff_at',clock_timestamp()-interval '10 days','status','FT','metric_schema_version','1.0.0','ingestion_mode','LIVE',
    'statistics',jsonb_build_object('shots_home',11,'shots_away',9),'coverage','{}'::jsonb),
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',990001,'league_id',100,'season_id',2026,'home_team_id',10,'away_team_id',11,
    'kickoff_at',clock_timestamp()-interval '10 days','status','FT','metric_schema_version','1.0.0','ingestion_mode','LIVE',
    'statistics',jsonb_build_object('shots_home',11,'shots_away',9),'coverage','{}'::jsonb));
insert into compare_v2.availability_revision_events(id,ledger_id,event_type,event_at,recorded_at,payload_hash)
overriding system value
select 9800030+step,980003,event_type,clock_timestamp(),clock_timestamp(),payload_hash
from compare_v2.availability_ledger cross join (values(1,'submitted'),(2,'certified')) event(step,event_type) where id=980003;
set local session_replication_role=origin;

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'batch-b',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='batch-b';
reset role;
select isnt((select claim->>'generation_cycle_key' from producer_test_state where label='batch-b'),(select generation_cycle_key from compare_v2.producer_claims where fixture_id=990010 and state='SUCCEEDED'),'changed certified source state creates a new deterministic cycle');
select is((select (claim->>'fixture_id')::integer from producer_test_state where label='batch-b'),990010,'state-driven re-emission stays on the same fixture');

set local role compare_v2_producer_runtime;
select compare_v2.producer_bind_feature_snapshot((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='batch-b'),repeat('c',64));
select compare_v2.producer_record_scorer_success((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='batch-b'));
update producer_test_state set emission_id=compare_v2.producer_persist_emission(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='batch-b'),
  (select payload from producer_test_state where label='payload'),'{}'::jsonb,'[]'::jsonb,repeat('d',64)
) where label='batch-b';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='batch-b'),'COMPLETED');
reset role;

select is((select count(*)::integer from compare_v2.forecast_emissions where fixture_id=990010),2,'state change creates exactly one newer emission');
select is((select count(*)::integer from compare_v2.forecast_emissions e join lateral(select event_type from compare_v2.forecast_emission_events where emission_id=e.emission_id order by recorded_at desc,id desc limit 1) ev on ev.event_type='created' where e.fixture_id=990010),1,'supersession leaves exactly one active emission');
select is((select count(*)::integer from compare_v2.forecast_emission_events where event_type='invalidated'),1,'previous emission is invalidated exactly once');
select is((select count(*)::integer from public.get_compare_v2_fixture_payload(990010)),1,'superseded producer output is uniquely app-servable');

select throws_ok(
  $$update compare_v2.producer_claims set generation_cycle_key=repeat('f',64) where fixture_id=990010$$,
  '55000',null,'arbitrary cycle rebinding is rejected'
);
select throws_ok(
  $$insert into compare_v2.producer_claims(producer_release_id,fixture_id,generation_cycle_key,schedule_ledger_id,source_revision_set_hash,source_ledger_ids,state)
    select producer_release_id,fixture_id,generation_cycle_key,schedule_ledger_id,source_revision_set_hash,source_ledger_ids,'CLAIMED'
    from compare_v2.producer_claims limit 1$$,
  '23505',null,'identical cycle cannot duplicate'
);
select is((select max(total_attempts) from compare_v2.producer_claims where fixture_id=990010),1,'successful cycles use one execution each');
select is((select count(*)::integer from compare_v2.bounded_shadow_run_fixtures),0,'normal producer does not touch bounded claims');
select is((select count(*)::integer from compare_v2.shadow_control_events),0,'normal producer does not touch shadow control');
select is((select max_claims_per_batch from compare_v2.producer_releases where producer_release_id='compare_v2_producer_1_0_0'),20,'certified finite batch cap is release-pinned');
select is((select max_attempts_per_cycle from compare_v2.producer_releases where producer_release_id='compare_v2_producer_1_0_0'),3,'three-attempt maximum is release-pinned');

set local session_replication_role=replica;
insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status)
values (990013,100,2026,20,21,clock_timestamp()+interval '3 days','NS');
insert into compare_v2.availability_ledger(
  id,source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
  availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
  first_available_at,ingested_at,valid_from,payload,payload_hash
) overriding system value
select 980013,'fixture_schedule','public.fixtures','fixture:990013','schedule-v1','certified',
  'live_system_observation','future_knowledge',clock_timestamp()+interval '3 days','scheduled','LIVE',
  clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 minute',
  jsonb_build_object('fixture_id',990013,'league_id',100,'season_id',2026,'home_team_id',20,'away_team_id',21,'kickoff_at',clock_timestamp()+interval '3 days'),
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',990013,'league_id',100,'season_id',2026,'home_team_id',20,'away_team_id',21,'kickoff_at',clock_timestamp()+interval '3 days'));
insert into compare_v2.availability_revision_events(id,ledger_id,event_type,event_at,recorded_at,payload_hash)
overriding system value
select 9800130+step,980013,event_type,clock_timestamp(),clock_timestamp(),payload_hash
from compare_v2.availability_ledger cross join (values(1,'submitted'),(2,'certified')) event(step,event_type) where id=980013;
set local session_replication_role=origin;

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'retry-1',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='retry-1';
reset role;
select is((select (claim->>'fixture_id')::integer from producer_test_state where label='retry-1'),990013,'retry fixture is discovered');
select is((select (claim->>'attempt_number')::integer from producer_test_state where label='retry-1'),1,'retry cycle begins at attempt one');
grant execute on function compare_v2.producer_begin_batch(text,text),compare_v2.producer_finalize_failure(uuid,text,boolean) to postgres;
select throws_ok(
  $$select compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')$$,
  '55000',null,'overlapping batch is rejected by PostgreSQL'
);
set local role compare_v2_producer_runtime;
update producer_test_state set payload=compare_v2.producer_claim_next(batch_id) where label='retry-1';
reset role;
select is((select payload from producer_test_state where label='retry-1'),null::jsonb,'running cycle cannot be claimed concurrently');
set local role compare_v2_producer_runtime;
update producer_test_state set payload=to_jsonb(compare_v2.producer_finalize_failure(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='retry-1'),'TRANSIENT_DATABASE',true
)) where label='retry-1';
reset role;
select is((select payload#>>'{}' from producer_test_state where label='retry-1'),'RETRYABLE_FAILED','first transient failure is retryable');
set local role compare_v2_producer_runtime;
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='retry-1'),'FAILED_RETRYABLE');

insert into producer_test_state(label,batch_id)
select 'retry-2',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='retry-2';
select compare_v2.producer_finalize_failure((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='retry-2'),'TRANSIENT_TIMEOUT',true);
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='retry-2'),'FAILED_RETRYABLE');
reset role;
select is((select (claim->>'attempt_number')::integer from producer_test_state where label='retry-2'),2,'same deterministic cycle receives attempt two');

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'retry-3',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='retry-3';
update producer_test_state set payload=to_jsonb(compare_v2.producer_finalize_failure(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='retry-3'),'TRANSIENT_DATABASE',true
)) where label='retry-3';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='retry-3'),'FAILED_TERMINAL');
reset role;
select is((select (claim->>'attempt_number')::integer from producer_test_state where label='retry-3'),3,'same deterministic cycle receives attempt three');
select is((select payload#>>'{}' from producer_test_state where label='retry-3'),'TERMINAL_FAILED','third transient failure exhausts the cycle');
select is((select total_attempts from compare_v2.producer_claims where fixture_id=990013),3,'retry accounting persists exactly three executions');
select is((select count(*)::integer from compare_v2.producer_claim_attempts pa join compare_v2.producer_claims c using(producer_claim_id) where c.fixture_id=990013),3,'there is no fourth claim attempt');
select throws_ok(
  $$select compare_v2.producer_finalize_failure(
    (select claim_attempt_id from compare_v2.producer_claim_attempts pa join compare_v2.producer_claims c using(producer_claim_id) where c.fixture_id=990013 order by attempt_number desc limit 1),
    'DETERMINISTIC_RUNTIME_FAILURE',false)$$,
  '55000',null,'terminal attempt cannot be finalized twice'
);

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'retry-4',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='retry-4';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='retry-4'),'COMPLETED');
reset role;
select is((select claim from producer_test_state where label='retry-4'),null::jsonb,'fourth execution for an exhausted cycle is impossible');

set local session_replication_role=replica;
insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status)
values (990015,100,2026,22,23,clock_timestamp()+interval '4 days','NS');
insert into compare_v2.availability_ledger(
  id,source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
  availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
  first_available_at,ingested_at,valid_from,payload,payload_hash
) overriding system value
select 980015,'fixture_schedule','public.fixtures','fixture:990015','schedule-v1','certified',
  'live_system_observation','future_knowledge',clock_timestamp()+interval '4 days','scheduled','LIVE',
  clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 minute',
  jsonb_build_object('fixture_id',990015,'league_id',100,'season_id',2026,'home_team_id',22,'away_team_id',23,'kickoff_at',clock_timestamp()+interval '4 days'),
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',990015,'league_id',100,'season_id',2026,'home_team_id',22,'away_team_id',23,'kickoff_at',clock_timestamp()+interval '4 days'));
insert into compare_v2.availability_revision_events(id,ledger_id,event_type,event_at,recorded_at,payload_hash)
overriding system value
select 9800150+step,980015,event_type,clock_timestamp(),clock_timestamp(),payload_hash
from compare_v2.availability_ledger cross join (values(1,'submitted'),(2,'certified')) event(step,event_type) where id=980015;
set local session_replication_role=origin;

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'recover-1',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='recover-1';
reset role;
select is((select (claim->>'fixture_id')::integer from producer_test_state where label='recover-1'),990015,'eventual-success fixture is discovered');
set local role compare_v2_producer_runtime;
update producer_test_state set payload=to_jsonb(compare_v2.producer_finalize_failure(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='recover-1'),'TRANSIENT_DATABASE',true
)) where label='recover-1';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='recover-1'),'FAILED_RETRYABLE');
reset role;
select is((select payload#>>'{}' from producer_test_state where label='recover-1'),'RETRYABLE_FAILED','transient eventual-success attempt remains retryable');

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'recover-2',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='recover-2';
reset role;
select is((select claim->>'generation_cycle_key' from producer_test_state where label='recover-2'),(select claim->>'generation_cycle_key' from producer_test_state where label='recover-1'),'transient retry preserves deterministic cycle identity');
select is((select (claim->>'attempt_number')::integer from producer_test_state where label='recover-2'),2,'eventual success uses the second execution');
set local role compare_v2_producer_runtime;
select compare_v2.producer_bind_feature_snapshot((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='recover-2'),repeat('e',64));
select compare_v2.producer_record_scorer_success((select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='recover-2'));
update producer_test_state set emission_id=compare_v2.producer_persist_emission(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='recover-2'),
  (select payload from producer_test_state where label='payload'),'{}'::jsonb,'[]'::jsonb,repeat('f',64)
) where label='recover-2';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='recover-2'),'COMPLETED');
reset role;
select is((select state from compare_v2.producer_claims where fixture_id=990015),'SUCCEEDED','retryable cycle can succeed without a new claim identity');
select is((select count(*)::integer from compare_v2.forecast_emissions where fixture_id=990015),1,'eventual success creates exactly one canonical emission');
select is((select count(*)::integer from compare_v2.forecast_emission_feature_lineage l join compare_v2.forecast_emissions e using(emission_id) where e.fixture_id=990015),1,'eventual success creates exactly one lineage row');

set local session_replication_role=replica;
insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status)
values (990016,100,2026,24,25,clock_timestamp()+interval '5 days','NS');
insert into compare_v2.availability_ledger(
  id,source_type,source_relation,source_entity_key,source_revision_id,source_quality_state,
  availability_certification_basis,temporal_kind,event_time,event_time_basis,ingestion_mode,
  first_available_at,ingested_at,valid_from,payload,payload_hash
) overriding system value
select 980016,'fixture_schedule','public.fixtures','fixture:990016','schedule-v1','certified',
  'live_system_observation','future_knowledge',clock_timestamp()+interval '5 days','scheduled','LIVE',
  clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 minute',clock_timestamp()-interval '1 minute',
  jsonb_build_object('fixture_id',990016,'league_id',100,'season_id',2026,'home_team_id',24,'away_team_id',25,'kickoff_at',clock_timestamp()+interval '5 days'),
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',990016,'league_id',100,'season_id',2026,'home_team_id',24,'away_team_id',25,'kickoff_at',clock_timestamp()+interval '5 days'));
insert into compare_v2.availability_revision_events(id,ledger_id,event_type,event_at,recorded_at,payload_hash)
overriding system value
select 9800160+step,980016,event_type,clock_timestamp(),clock_timestamp(),payload_hash
from compare_v2.availability_ledger cross join (values(1,'submitted'),(2,'certified')) event(step,event_type) where id=980016;
set local session_replication_role=origin;

set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'deterministic-1',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='deterministic-1';
reset role;
select is((select (claim->>'fixture_id')::integer from producer_test_state where label='deterministic-1'),990016,'deterministic-failure fixture is discovered');
set local role compare_v2_producer_runtime;
update producer_test_state set payload=to_jsonb(compare_v2.producer_finalize_failure(
  (select (claim->>'claim_attempt_id')::uuid from producer_test_state where label='deterministic-1'),'DETERMINISTIC_RUNTIME_FAILURE',false
)) where label='deterministic-1';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='deterministic-1'),'FAILED_TERMINAL');
reset role;
select is((select payload#>>'{}' from producer_test_state where label='deterministic-1'),'TERMINAL_FAILED','deterministic failure is terminal immediately');
set local role compare_v2_producer_runtime;
insert into producer_test_state(label,batch_id)
select 'deterministic-2',(compare_v2.producer_begin_batch('compare_v2_producer_1_0_0','21aaebb8330bd25a6e8c7a66a8e02d4e5559a125d97f9c2d4ebd757394c6c53f')->>'batch_id')::uuid;
update producer_test_state set claim=compare_v2.producer_claim_next(batch_id) where label='deterministic-2';
select compare_v2.producer_close_batch((select batch_id from producer_test_state where label='deterministic-2'),'COMPLETED');
reset role;
select is((select claim from producer_test_state where label='deterministic-2'),null::jsonb,'deterministic terminal cycle is never retried');
select is((select count(*)::integer from compare_v2.producer_claim_attempts pa join compare_v2.producer_claims c using(producer_claim_id) where c.fixture_id=990016),1,'deterministic terminal cycle consumes exactly one attempt');

select * from finish();
rollback;
