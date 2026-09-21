begin;

create extension if not exists pgtap with schema extensions;
select plan(18);

select has_function(
  'public',
  'get_compare_v2_fixture_payload',
  array['integer'],
  'Compare V2 app RPC exists'
);
select function_owner_is(
  'public',
  'get_compare_v2_fixture_payload',
  array['integer'],
  'winai_function_owner',
  'RPC uses the dedicated application-function owner'
);
select function_privs_are(
  'public',
  'get_compare_v2_fixture_payload',
  array['integer'],
  'authenticated',
  array['EXECUTE'],
  'authenticated has only execute on the RPC'
);
select function_privs_are(
  'public',
  'get_compare_v2_fixture_payload',
  array['integer'],
  'anon',
  array[]::text[],
  'anon cannot execute the RPC'
);
select function_privs_are(
  'public',
  'get_compare_v2_fixture_payload',
  array['integer'],
  'service_role',
  array[]::text[],
  'service_role is not an app-serving shortcut'
);
select ok(
  not has_schema_privilege('authenticated', 'compare_v2', 'USAGE'),
  'authenticated cannot use the private schema'
);
select ok(
  not has_table_privilege('authenticated', 'compare_v2.forecast_emissions', 'SELECT'),
  'authenticated cannot read emissions directly'
);
select results_eq(
  $$select deployment_manifest_hash from compare_v2.app_serving_releases where release_key='compare_v2_app_v1'$$,
  $$values ('b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93'::text)$$,
  'serving release is pinned to the certified deployment manifest'
);

set local session_replication_role = replica;

insert into public.fixtures(id, date)
values (900001, clock_timestamp() + interval '1 day');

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
  from generate_series(1,51) n
), payload as (
  select jsonb_build_object('selectors',jsonb_agg(selector order by selector->>'selector_id')) value
  from (select selector from ready union all select selector from filler) all_selectors
)
insert into compare_v2.forecast_emissions(
  emission_id, fixture_id, feature_snapshot_id, source_revision_set_hash,
  deployment_manifest_hash, contract_registry_hash, universe_version,
  availability_status, selector_status_summary, availability_notes, attempt_id,
  bridge_provenance_hash, deployment_manifest_internal_hash, selector_registry_hash,
  source_dependency_manifest_hash, provenance_root_hash, selector_outputs
)
select
  '00000000-0000-4000-8000-000000000001',900001,'fixture:900001:cutoff',repeat('f',64),
  'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
  '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
  'future_winalyze_v1_excludes_27_390_486_609','AVAILABILITY_CERTIFIED','{}','[]',
  '00000000-0000-4000-8000-000000000101',repeat('e',64),
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  repeat('d',64),value
from payload;

insert into compare_v2.forecast_emission_events(emission_id,event_type)
values ('00000000-0000-4000-8000-000000000001','created');

select is((select count(*)::integer from public.get_compare_v2_fixture_payload(900001)),1,'one valid emission is served');
select is((select (markets->'btts'->>'yes_percent')::numeric from public.get_compare_v2_fixture_payload(900001)),60::numeric,'BTTS is normalized to percent server-side');
select is((select (markets->'possession'->>'expected_home_percent')::numeric from public.get_compare_v2_fixture_payload(900001)),55::numeric,'possession retains certified percent semantics');
select is((select (markets->'tackles'->>'over_percent')::numeric from public.get_compare_v2_fixture_payload(900001)),75::numeric,'tackles over is derived from the certified PMF');
select is((select jsonb_array_length(markets->'c22_2t_1x2_uo'->'outcomes') from public.get_compare_v2_fixture_payload(900001)),18,'C22 publishes exactly the certified H2 combinations');

update compare_v2.forecast_emissions
set deployment_manifest_hash = repeat('0',64)
where emission_id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload(900001)),0,'wrong serving version fails closed');
update compare_v2.forecast_emissions
set deployment_manifest_hash = 'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93'
where emission_id = '00000000-0000-4000-8000-000000000001';

update compare_v2.forecast_emissions e
set selector_outputs = jsonb_set(e.selector_outputs,'{selectors}',(
  select jsonb_agg(case when selector->>'selector_id'='btts' then jsonb_set(selector,'{product_status}','"POLICY_BLOCKED"') else selector end)
  from jsonb_array_elements(e.selector_outputs->'selectors') selector
)) where emission_id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload(900001)),0,'POLICY_BLOCKED selector is never served');

update compare_v2.forecast_emissions e
set selector_outputs = jsonb_set(e.selector_outputs,'{selectors}',(
  select jsonb_agg(case when selector->>'selector_id'='btts' then jsonb_set(selector,'{product_status}','"LINE_HOLDOUT_REQUIRED"') else selector end)
  from jsonb_array_elements(e.selector_outputs->'selectors') selector
)) where emission_id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload(900001)),0,'LINE_HOLDOUT_REQUIRED selector is never served');

update compare_v2.forecast_emissions e
set selector_outputs = jsonb_set(e.selector_outputs,'{selectors}',(
  select jsonb_agg(case when selector->>'selector_id'='btts' then jsonb_set(selector,'{product_status}','"READY"') else selector end)
  from jsonb_array_elements(e.selector_outputs->'selectors') selector
)) where emission_id = '00000000-0000-4000-8000-000000000001';

insert into compare_v2.forecast_emission_events(emission_id,event_type)
values ('00000000-0000-4000-8000-000000000001','invalidated');
select is((select count(*)::integer from public.get_compare_v2_fixture_payload(900001)),0,'invalidated emission fails closed');

select throws_ok(
  $$set local role anon; select * from public.get_compare_v2_fixture_payload(900001)$$,
  '42501',
  null,
  'anon execution is denied'
);

select * from finish();
rollback;
