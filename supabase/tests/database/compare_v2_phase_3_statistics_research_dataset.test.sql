begin;
select plan(12);

insert into public.leagues(id,name) values(993,'Statistics Research League');
insert into public.seasons(id,league_id,name) values(993,993,'Statistics Research Season');
insert into public.teams(id,name) values(9931,'Statistics Team 1'),(9932,'Statistics Team 2'),(9933,'Statistics Team 3'),(9934,'Statistics Team 4');
insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status) values
  (993001,993,993,9931,9932,'2024-01-01T12:00:00Z','FT'),
  (993002,993,993,9933,9934,'2024-01-02T12:00:00Z','FT'),
  (993003,993,993,9931,9934,'2024-01-03T12:00:00Z','FT');
insert into public.match_statistics(fixture_id,shots_home,shots_away,shots_on_target_home,shots_on_target_away,corners_home,corners_away,last_updated) values
  (993001,10,8,3,2,4,5,'2024-01-01T14:00:00Z'),
  (993002,3,7,9,2,6,2,'2024-01-02T14:00:00Z'),
  (993003,0,0,0,0,0,0,'2024-01-03T14:00:00Z');

create temp table phase3_import(import_id uuid);
with imported as (
  insert into compare_v2.research_statistics_imports(extraction_method,source_export_sha256,exported_ft_row_count,imported_local_ft_row_count,unmatched_local_fixture_count)
  values ('pgTAP synthetic import',repeat('a',64),3,3,0)
  returning import_id
)
insert into phase3_import select import_id from imported;
create temp table phase3_runs(metric_key text primary key, run_id uuid);
insert into phase3_runs select 'SHOTS_FT',compare_v2.materialize_statistics_sports_time_dataset((select import_id from phase3_import),'SHOTS_FT','2024-01-10T00:00:00Z');
insert into phase3_runs select 'SOT_FT',compare_v2.materialize_statistics_sports_time_dataset((select import_id from phase3_import),'SOT_FT','2024-01-10T00:00:00Z');
insert into phase3_runs select 'CORNERS_FT',compare_v2.materialize_statistics_sports_time_dataset((select import_id from phase3_import),'CORNERS_FT','2024-01-10T00:00:00Z');

select is((select eligible from compare_v2.research_statistics_dataset_rows where run_id=(select run_id from phase3_runs where metric_key='SHOTS_FT') and fixture_id=993002),true,'SOT inconsistency does not exclude a valid SHOTS observation');
select is((select eligible from compare_v2.research_statistics_dataset_rows where run_id=(select run_id from phase3_runs where metric_key='CORNERS_FT') and fixture_id=993002),true,'SOT inconsistency does not exclude a valid CORNERS observation');
select is((select eligible from compare_v2.research_statistics_dataset_rows where run_id=(select run_id from phase3_runs where metric_key='SOT_FT') and fixture_id=993002),false,'SOT inconsistency excludes only SOT');
select is((select exclusion_reason from compare_v2.research_statistics_dataset_rows where run_id=(select run_id from phase3_runs where metric_key='SOT_FT') and fixture_id=993002),'sot_exceeds_shots','SOT exclusion records the reconciliation failure');
select is((select count(*)::integer from compare_v2.research_statistics_dataset_rows where fixture_id=993003 and not eligible and all_six_targets_zero),3,'all-six-zero raw fixture is preserved and independently ineligible in all three families');
select is((select target_home from compare_v2.research_statistics_dataset_rows where run_id=(select run_id from phase3_runs where metric_key='SHOTS_FT') and fixture_id=993002),3,'raw SHOTS value is preserved without correction');
select ok((select run.dataset_hash=compare_v2.canonical_jsonb_sha256(coalesce(jsonb_agg(jsonb_build_object('fixture_id',row.fixture_id,'raw_statistic_hash',row.raw_statistic_hash,'eligible',row.eligible,'exclusion_reason',row.exclusion_reason) order by row.fixture_id),'[]'::jsonb)) from compare_v2.research_statistics_dataset_runs run join compare_v2.research_statistics_dataset_rows row on row.run_id=run.run_id where run.run_id=(select run_id from phase3_runs where metric_key='SHOTS_FT') group by run.dataset_hash),'snapshot hash reconstructs from exact row provenance');
select is((select historical_row_count from compare_v2.statistics_sports_time_feature_provenance((select run_id from phase3_runs where metric_key='SHOTS_FT'),993002)),1,'point-in-time provenance includes only strictly earlier eligible fixture');
select ok(not exists(select 1 from jsonb_array_elements((select historical_fixture_set from compare_v2.statistics_sports_time_feature_provenance((select run_id from phase3_runs where metric_key='SHOTS_FT'),993002)) ) value where (value->>'fixture_id')::integer=993002),'point-in-time provenance always excludes the target fixture');
select throws_ok($$ update compare_v2.research_statistics_dataset_runs set dataset_hash=repeat('0',64) where run_id=(select run_id from phase3_runs where metric_key='SHOTS_FT') $$,'P0001','compare_v2: research_statistics_dataset_runs is append-only','statistics snapshots are immutable');
select ok(not has_function_privilege('authenticated','compare_v2.materialize_statistics_sports_time_dataset(uuid,text,timestamp with time zone)'::regprocedure,'EXECUTE'),'statistics materialization is not client-accessible');
select ok((select classification='research_only' from compare_v2.research_statistics_imports where import_id=(select import_id from phase3_import)),'raw import is permanently research-only');

select * from finish();
rollback;
