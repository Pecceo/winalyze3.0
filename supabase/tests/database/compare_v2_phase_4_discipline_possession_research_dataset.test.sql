begin;
select plan(17);

insert into public.countries(id,name) values(994,'Phase 4 Test Country');
insert into public.leagues(id,name,country) values(994,'Phase 4 Canonical League',994);

create temp table phase4_import(import_id uuid);
with imported as (
  insert into compare_v2.research_phase4_imports(
    extraction_method,fixtures_export_sha256,statistics_export_sha256,league_catalog_export_sha256,
    source_revision_set_hash,exported_ft_fixture_count,exported_statistics_row_count,exported_league_count
  ) values ('pgTAP synthetic import',repeat('a',64),repeat('b',64),repeat('c',64),repeat('d',64),3,2,1)
  returning import_id
)
insert into phase4_import select import_id from imported;

insert into compare_v2.research_phase4_raw_leagues(import_id,league_id,league_name,country,raw_league_hash)
select import_id,994,'Phase 4 Canonical League',994,compare_v2.research_phase4_raw_league_hash(994,'Phase 4 Canonical League',994) from phase4_import;
insert into compare_v2.research_phase4_raw_fixtures(import_id,fixture_id,kickoff,league_id,season_id,home_team_id,away_team_id,status,raw_fixture_hash)
select import_id,994001,'2024-01-01T12:00:00Z'::timestamptz,994,994,9941,9942,'FT',compare_v2.research_phase4_raw_fixture_hash(994001,'2024-01-01T12:00:00Z'::timestamptz,994,994,9941,9942,'FT') from phase4_import
union all select import_id,994002,'2024-01-02T12:00:00Z'::timestamptz,994,994,9943,9944,'FT',compare_v2.research_phase4_raw_fixture_hash(994002,'2024-01-02T12:00:00Z'::timestamptz,994,994,9943,9944,'FT') from phase4_import
union all select import_id,994003,'2024-01-03T12:00:00Z'::timestamptz,994,994,9941,9944,'FT',compare_v2.research_phase4_raw_fixture_hash(994003,'2024-01-03T12:00:00Z'::timestamptz,994,994,9941,9944,'FT') from phase4_import;
insert into compare_v2.research_phase4_raw_statistics(import_id,fixture_id,fouls_home,fouls_away,yellow_cards_home,yellow_cards_away,possession_home,possession_away,last_updated,raw_statistic_hash)
select import_id,994001,0,0,0,0,52,48,'2024-01-01T14:00:00Z'::timestamptz,compare_v2.research_phase4_raw_statistics_hash(994001,0,0,0,0,52,48,'2024-01-01T14:00:00Z'::timestamptz) from phase4_import
union all select import_id,994002,9,12,2,1,0,0,'2024-01-02T14:00:00Z'::timestamptz,compare_v2.research_phase4_raw_statistics_hash(994002,9,12,2,1,0,0,'2024-01-02T14:00:00Z'::timestamptz) from phase4_import;

select lives_ok($$ select compare_v2.assert_phase4_import_complete((select import_id from phase4_import)) $$,'phase 4 import manifest count matches immutable raw tables');
select is((select count(*)::integer from compare_v2.phase4_canonical_league_mapping_mismatches((select import_id from phase4_import))),0,'imported league mapping matches canonical local league id/name mapping');

create temp table phase4_runs(metric_key text primary key,run_id uuid);
insert into phase4_runs select 'FOULS_FT',compare_v2.materialize_phase4_sports_time_dataset((select import_id from phase4_import),'FOULS_FT','2024-01-10T00:00:00Z');
insert into phase4_runs select 'YELLOW_CARDS_FT',compare_v2.materialize_phase4_sports_time_dataset((select import_id from phase4_import),'YELLOW_CARDS_FT','2024-01-10T00:00:00Z');
insert into phase4_runs select 'POSSESSION_FT',compare_v2.materialize_phase4_sports_time_dataset((select import_id from phase4_import),'POSSESSION_FT','2024-01-10T00:00:00Z');

select is((select eligible from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='FOULS_FT') and fixture_id=994001),false,'suspicious 0-0 pair is ineligible only for FOULS');
select is((select exclusion_reason from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='FOULS_FT') and fixture_id=994001),'suspicious_fouls_zero_pair','FOULS zero-pair exclusion is explicit');
select is((select eligible from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='YELLOW_CARDS_FT') and fixture_id=994001),true,'observed 0-0 yellow-card pair remains eligible');
select is((select eligible from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='POSSESSION_FT') and fixture_id=994001),true,'valid possession remains eligible despite FOULS anomaly');
select is((select eligible from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='POSSESSION_FT') and fixture_id=994002),false,'0-0 possession pair is ineligible only for POSSESSION');
select is((select exclusion_reason from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='POSSESSION_FT') and fixture_id=994002),'possession_sum_outside_rounding','POSSESSION reconciliation failure is explicit');
select is((select (coverage->>'ft_fixture_rows')::integer from compare_v2.research_phase4_dataset_runs where run_id=(select run_id from phase4_runs where metric_key='FOULS_FT')),3,'coverage counts fixture rows rather than exclusion groups');
select is((select (coverage->>'eligible_rows')::integer from compare_v2.research_phase4_dataset_runs where run_id=(select run_id from phase4_runs where metric_key='POSSESSION_FT')),1,'coverage reports family-specific eligible rows');
select is((select target_home from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='FOULS_FT') and fixture_id=994002),9,'raw FOULS value is retained without correction');
select is((select league_name from compare_v2.research_phase4_dataset_rows where run_id=(select run_id from phase4_runs where metric_key='YELLOW_CARDS_FT') and fixture_id=994002),'Phase 4 Canonical League','reports receive the imported canonical league name');
select is((select historical_row_count from compare_v2.phase4_sports_time_feature_provenance((select run_id from phase4_runs where metric_key='YELLOW_CARDS_FT'),994002)),1,'point-in-time provenance contains eligible strictly earlier rows');
select ok(not exists(select 1 from jsonb_array_elements((select historical_fixture_set from compare_v2.phase4_sports_time_feature_provenance((select run_id from phase4_runs where metric_key='YELLOW_CARDS_FT'),994002))) value where (value->>'fixture_id')::integer=994002),'target fixture is never in its own historical provenance');
select throws_ok($$ update compare_v2.research_phase4_raw_statistics set fouls_home=1 where import_id=(select import_id from phase4_import) and fixture_id=994002 $$,'P0001','compare_v2: research_phase4_raw_statistics is append-only','phase 4 raw import is immutable');
select throws_ok($$ update compare_v2.research_phase4_dataset_runs set dataset_hash=repeat('0',64) where run_id=(select run_id from phase4_runs where metric_key='FOULS_FT') $$,'P0001','compare_v2: research_phase4_dataset_runs is append-only','phase 4 snapshots are immutable');
select ok(not has_function_privilege('authenticated','compare_v2.materialize_phase4_sports_time_dataset(uuid,text,timestamp with time zone)'::regprocedure,'EXECUTE'),'phase 4 materialization is not client-accessible');

select * from finish();
rollback;
