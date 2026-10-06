begin;

create extension if not exists pgtap with schema extensions;
select plan(35);

select has_function(
  'public',
  'get_compare_v2_fixture_payload_v2',
  array['integer'],
  'Compare V2 app RPC exists'
);
select function_owner_is(
  'public',
  'get_compare_v2_fixture_payload_v2',
  array['integer'],
  'winai_function_owner',
  'RPC uses the dedicated application-function owner'
);
select function_privs_are(
  'public',
  'get_compare_v2_fixture_payload_v2',
  array['integer'],
  'authenticated',
  array['EXECUTE'],
  'authenticated has only execute on the RPC'
);
select function_privs_are(
  'public',
  'get_compare_v2_fixture_payload_v2',
  array['integer'],
  'anon',
  array[]::text[],
  'anon cannot execute the RPC'
);
select function_privs_are(
  'public',
  'get_compare_v2_fixture_payload_v2',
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
  $$select deployment_manifest_hash from compare_v2.app_serving_releases where release_key='compare_v2_app_v2'$$,
  $$values ('b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93'::text)$$,
  'serving release is pinned to the certified deployment manifest'
);
select ok(
  has_function_privilege('compare_v2_producer_runner_login','compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
  'dedicated producer runtime can use only the versioned persist interface'
);
select ok(
  not has_function_privilege('anon','compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
  'anon cannot persist a Wave 1 emission'
);
select ok(
  not has_function_privilege('authenticated','compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
  'authenticated cannot persist a Wave 1 emission'
);
select ok(
  not has_function_privilege('service_role','compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
  'service_role cannot persist a Wave 1 emission'
);
select ok(
  not has_function_privilege('compare_v2_shadow_runner_login','compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)','EXECUTE'),
  'bounded runtime cannot persist a normal-producer emission'
);
select ok(
  (select p.proconfig @> array['search_path=""']::text[]
   from pg_proc p
   where p.oid='compare_v2.producer_persist_emission_v2(uuid,jsonb,jsonb,jsonb,text)'::regprocedure),
  'new producer security-definer function uses an empty search path'
);
select results_eq(
  $$select app_release_key from compare_v2.producer_releases where producer_release_id='compare_v2_producer_1_1_0'$$,
  $$values ('compare_v2_app_v2'::text)$$,
  'new immutable producer identity binds only to the v2 serving contract'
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
), wave1(selector) as (
  select jsonb_build_object(
    'selector_id',id,'fixture_id',900001,'period',case when id like 'uo_%' then 'H1' else 'FT' end,
    'scope',case when id='uo_team_1h' then 'team' else 'match' end,
    'derivation_contract','compare_v2_wave1_selector_v1',
    'feature_snapshot_id','fixture:900001:cutoff','source_revision_set_hash',repeat('f',64),
    'deployment_manifest_hash','b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93',
    'frozen_selector_registry_hash','9f59df3f6c2ee876332704dec1369ccc1441c966e307da87fc97851661c4ebe4',
    'universe_version','future_winalyze_v1_excludes_27_390_486_609',
    'computation_status','COMPUTED','product_status','READY','provenance_hash',repeat('b',64),
    'value',case id
      when 'uo_match_1h' then (select jsonb_object_agg(line::text,jsonb_build_object('over',0.6,'under',0.4)) from unnest(array[0.5,1.5,2.5]) line)
      when 'uo_team_1h' then jsonb_build_object(
        'home',(select jsonb_object_agg(line::text,jsonb_build_object('over',0.7,'under',0.3)) from unnest(array[0.5,1.5]) line),
        'away',(select jsonb_object_agg(line::text,jsonb_build_object('over',0.2,'under',0.8)) from unnest(array[0.5,1.5]) line))
      when 'c06_gng_uo' then (select jsonb_object_agg(line::text,jsonb_build_object(
        'goal_over',0.1,'goal_under',0.2,'nogoal_over',0.3,'nogoal_under',0.4)) from unnest(array[0.5,1.5,2.5,3.5,4.5]) line)
      when 'c16_uo_home_away' then (select jsonb_object_agg(line::text,jsonb_build_object(
        'home_over_away_over',0.1,'home_over_away_under',0.2,
        'home_under_away_over',0.3,'home_under_away_under',0.4)) from unnest(array[0.5,1.5,2.5,3.5,4.5]) line)
      else (select jsonb_object_agg(line::text,jsonb_build_object('yes',0.8,'no',0.2)) from unnest(array[0.5,1.5,2.5,3.5,4.5]) line)
    end)
  from unnest(array[
    'uo_match_1h','uo_team_1h','c06_gng_uo','c16_uo_home_away',
    'cc_goal_or_over','cc_goal_or_under','cc_nogoal_or_over','cc_nogoal_or_under']) id
), payload as (
  select jsonb_build_object(
    'selectors',(select jsonb_agg(selector order by selector->>'selector_id') from (
      select selector from ready union all select selector from filler) all_selectors),
    'wave1_registry_version','compare_v2_wave1_selector_v1',
    'wave1_selectors',(select jsonb_agg(selector order by selector->>'selector_id') from wave1)
  ) value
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
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  'future_winalyze_v1_excludes_27_390_486_609','AVAILABILITY_CERTIFIED','{}','[]',
  '00000000-0000-4000-8000-000000000101',repeat('e',64),
  '4e4279a14253685645c37f014ca33f5852c1e525084f4b80ebb3376661795593',
  '2a4c7c74269048fe33a3fc96e6486ea5f2633c381aa24e8aafa1232cfb7e5061',
  '783cf5806afde703290b79928233700d37cf5b063022fe887018d05ae85ecaa9',
  repeat('d',64),value
from payload;

insert into compare_v2.forecast_emission_events(emission_id,event_type)
values ('00000000-0000-4000-8000-000000000001','created');

select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),1,'one valid emission is served');
select is((select (markets->'btts'->>'yes_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),60::numeric,'BTTS is normalized to percent server-side');
select is((select (markets->'possession'->>'expected_home_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),55::numeric,'possession retains certified percent semantics');
select is((select (markets->'tackles'->>'over_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),75::numeric,'tackles over is derived from the certified PMF');
select is((select jsonb_array_length(markets->'c22_2t_1x2_uo'->'outcomes') from public.get_compare_v2_fixture_payload_v2(900001)),18,'C22 publishes exactly the certified H2 combinations');
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001) p cross join lateral jsonb_object_keys(p.markets) key),16,'v2 serves exactly the eight existing and eight Wave 1 markets');
select is((select (markets->'uo_match_1h'->'lines'->0->>'over_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),60::numeric,'H1 match O/U is served as percent');
select is((select (markets->'uo_team_1h'->'lines'->2->>'over_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),20::numeric,'H1 away team value keeps its side');
select is((select (markets->'c06_gng_uo'->'outcomes'->0->>'probability_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),10::numeric,'C06 joint cell is served directly');
select is((select (markets->'c16_uo_home_away'->'outcomes'->1->>'probability_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),20::numeric,'C16 joint cell is served directly');
select is((select (markets->'cc_goal_or_over'->'lines'->0->>'yes_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),80::numeric,'Goal O Over union is served');
select is((select (markets->'cc_nogoal_or_under'->'lines'->0->>'yes_percent')::numeric from public.get_compare_v2_fixture_payload_v2(900001)),80::numeric,'NoGoal O Under union is served');
select is((select count(*)::integer from public.get_compare_v2_fixture_payload(900001)),0,'v1 serving cannot misclassify the v2 emission');
savepoint missing_wave1;
update compare_v2.forecast_emissions set selector_outputs=selector_outputs-'wave1_selectors'
where emission_id='00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),0,'partial Wave 1 emission fails closed');
rollback to savepoint missing_wave1;
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),1,'complete Wave 1 emission remains available');

update compare_v2.forecast_emissions
set deployment_manifest_hash = repeat('0',64)
where emission_id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),0,'wrong serving version fails closed');
update compare_v2.forecast_emissions
set deployment_manifest_hash = 'b64af12f2766a012ae097b4ae057b18ff4d5f8a86441c09afac83728cf571b93'
where emission_id = '00000000-0000-4000-8000-000000000001';

update compare_v2.forecast_emissions e
set selector_outputs = jsonb_set(e.selector_outputs,'{selectors}',(
  select jsonb_agg(case when selector->>'selector_id'='btts' then jsonb_set(selector,'{product_status}','"POLICY_BLOCKED"') else selector end)
  from jsonb_array_elements(e.selector_outputs->'selectors') selector
)) where emission_id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),0,'POLICY_BLOCKED selector is never served');

update compare_v2.forecast_emissions e
set selector_outputs = jsonb_set(e.selector_outputs,'{selectors}',(
  select jsonb_agg(case when selector->>'selector_id'='btts' then jsonb_set(selector,'{product_status}','"LINE_HOLDOUT_REQUIRED"') else selector end)
  from jsonb_array_elements(e.selector_outputs->'selectors') selector
)) where emission_id = '00000000-0000-4000-8000-000000000001';
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),0,'LINE_HOLDOUT_REQUIRED selector is never served');

update compare_v2.forecast_emissions e
set selector_outputs = jsonb_set(e.selector_outputs,'{selectors}',(
  select jsonb_agg(case when selector->>'selector_id'='btts' then jsonb_set(selector,'{product_status}','"READY"') else selector end)
  from jsonb_array_elements(e.selector_outputs->'selectors') selector
)) where emission_id = '00000000-0000-4000-8000-000000000001';

insert into compare_v2.forecast_emission_events(emission_id,event_type)
values ('00000000-0000-4000-8000-000000000001','invalidated');
select is((select count(*)::integer from public.get_compare_v2_fixture_payload_v2(900001)),0,'invalidated emission fails closed');

select throws_ok(
  $$set local role anon; select * from public.get_compare_v2_fixture_payload_v2(900001)$$,
  '42501',
  null,
  'anon execution is denied'
);

select * from finish();
rollback;
