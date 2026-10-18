begin;
select plan(17);

insert into public.countries(id,name) values(995,'Phase 5 Test Country');
insert into public.leagues(id,name,country) values(995,'Phase 5 Canonical League',995);

create temp table phase5_import(import_id uuid);
with imported as (
  insert into compare_v2.research_phase5_imports(extraction_method,fixtures_export_sha256,statistics_export_sha256,league_catalog_export_sha256,source_revision_set_hash,exported_ft_fixture_count,exported_statistics_row_count,exported_league_count)
  values('pgTAP synthetic import',repeat('a',64),repeat('b',64),repeat('c',64),repeat('d',64),3,2,1) returning import_id
) insert into phase5_import select import_id from imported;
insert into compare_v2.research_phase5_raw_leagues(import_id,league_id,league_name,country,raw_league_hash)
select import_id,995,'Phase 5 Canonical League',995,compare_v2.phase5_raw_league_hash(995,'Phase 5 Canonical League',995) from phase5_import;
insert into compare_v2.research_phase5_raw_fixtures(import_id,fixture_id,kickoff,league_id,season_id,home_team_id,away_team_id,status,raw_fixture_hash)
select import_id,995001,'2024-01-01T12:00:00Z'::timestamptz,995,995,9951,9952,'FT',compare_v2.phase5_raw_fixture_hash(995001,'2024-01-01T12:00:00Z'::timestamptz,995,995,9951,9952,'FT') from phase5_import union all
select import_id,995002,'2024-01-02T12:00:00Z'::timestamptz,995,995,9953,9954,'FT',compare_v2.phase5_raw_fixture_hash(995002,'2024-01-02T12:00:00Z'::timestamptz,995,995,9953,9954,'FT') from phase5_import union all
select import_id,995003,'2024-01-03T12:00:00Z'::timestamptz,995,995,9951,9954,'FT',compare_v2.phase5_raw_fixture_hash(995003,'2024-01-03T12:00:00Z'::timestamptz,995,995,9951,9954,'FT') from phase5_import;
insert into compare_v2.research_phase5_raw_statistics(import_id,fixture_id,saves_home,saves_away,tackles_home,tackles_away,offsides_home,offsides_away,red_cards_home,red_cards_away,shots_on_target_home,shots_on_target_away,last_updated,raw_statistic_hash)
select import_id,995001,5,0,0,0,0,0,0,0,2,2,'2024-01-01T14:00:00Z'::timestamptz,compare_v2.phase5_raw_statistic_hash(995001,5,0,0,0,0,0,0,0,2,2,'2024-01-01T14:00:00Z'::timestamptz) from phase5_import union all
select import_id,995002,2,4,13,10,1,2,1,0,8,4,'2024-01-02T14:00:00Z'::timestamptz,compare_v2.phase5_raw_statistic_hash(995002,2,4,13,10,1,2,1,0,8,4,'2024-01-02T14:00:00Z'::timestamptz) from phase5_import;

select lives_ok($$select compare_v2.assert_phase5_import_complete((select import_id from phase5_import))$$,'Phase 5 manifest matches immutable raw rows');
select is((select count(*)::integer from compare_v2.phase5_canonical_league_mapping_mismatches((select import_id from phase5_import))),0,'canonical league mapping matches');
select is((select count(*)::integer from compare_v2.research_phase5_tackles_exclusion_periods),3,'only the three evidence-led tackle periods are configured');

create temp table phase5_runs(metric_key text primary key,run_id uuid);
insert into phase5_runs select 'SAVES_FT',compare_v2.materialize_phase5_sports_time_dataset((select import_id from phase5_import),'SAVES_FT','2024-01-10T00:00:00Z');
insert into phase5_runs select 'TACKLES_FT',compare_v2.materialize_phase5_sports_time_dataset((select import_id from phase5_import),'TACKLES_FT','2024-01-10T00:00:00Z');
insert into phase5_runs select 'OFFSIDES_FT',compare_v2.materialize_phase5_sports_time_dataset((select import_id from phase5_import),'OFFSIDES_FT','2024-01-10T00:00:00Z');
insert into phase5_runs select 'RED_CARDS_FT',compare_v2.materialize_phase5_sports_time_dataset((select import_id from phase5_import),'RED_CARDS_FT','2024-01-10T00:00:00Z');

select is((select eligible from compare_v2.research_phase5_dataset_rows where run_id=(select run_id from phase5_runs where metric_key='SAVES_FT') and fixture_id=995001),true,'direct SAVES retains a saves-greater-than-opponent-SOT observation');
select is((select eligible from compare_v2.research_phase5_dataset_rows where run_id=(select run_id from phase5_runs where metric_key='TACKLES_FT') and fixture_id=995001),true,'ordinary observed tackles 0-0 remains eligible outside documented periods');
select is((select eligible from compare_v2.research_phase5_dataset_rows where run_id=(select run_id from phase5_runs where metric_key='OFFSIDES_FT') and fixture_id=995001),true,'observed offsides 0-0 remains eligible');
select is((select eligible from compare_v2.research_phase5_dataset_rows where run_id=(select run_id from phase5_runs where metric_key='RED_CARDS_FT') and fixture_id=995001),true,'observed red-cards 0-0 remains eligible');
select is((select exclusion_reason from compare_v2.research_phase5_dataset_rows where run_id=(select run_id from phase5_runs where metric_key='SAVES_FT') and fixture_id=995003),'missing_match_statistics','missing statistic row is a family-specific explicit exclusion');
select is((select (coverage->>'ft_fixture_rows')::integer from compare_v2.research_phase5_dataset_runs where run_id=(select run_id from phase5_runs where metric_key='TACKLES_FT')),3,'coverage counts fixtures rather than exclusion groups');
select is((select (coverage->>'eligible_rows')::integer from compare_v2.research_phase5_dataset_runs where run_id=(select run_id from phase5_runs where metric_key='SAVES_FT')),2,'direct SAVES has two eligible fixture rows');
select is((select historical_row_count from compare_v2.phase5_sports_time_feature_provenance((select run_id from phase5_runs where metric_key='RED_CARDS_FT'),995002)),1,'point-in-time provenance uses only strictly earlier eligible rows');
select is((select source_revision_set_hash from compare_v2.phase5_sports_time_feature_provenance((select run_id from phase5_runs where metric_key='RED_CARDS_FT'),995002)),repeat('d',64),'provenance returns exact source revision-set hash');
select throws_ok($$update compare_v2.research_phase5_raw_statistics set saves_home=1 where import_id=(select import_id from phase5_import) and fixture_id=995002$$,'P0001','compare_v2: research_phase5_raw_statistics is append-only','raw Phase 5 imports are immutable');
select throws_ok($$update compare_v2.research_phase5_tackles_exclusion_periods set reason='mutated' where period_key='league_609_2023_jul_aug'$$,'P0001','compare_v2: research_phase5_tackles_exclusion_periods is append-only','evidence-led exclusion policy is immutable');
select ok(not has_function_privilege('authenticated','compare_v2.materialize_phase5_sports_time_dataset(uuid,text,timestamp with time zone)'::regprocedure,'EXECUTE'),'Phase 5 materialization is not client accessible');
select ok((select count(*) from compare_v2.feature_registry where feature_key in ('saves_ft_point_in_time','tackles_ft_point_in_time','offsides_ft_point_in_time','red_cards_ft_point_in_time') and feature_hash ~ '^[0-9a-f]{64}$')=4,'all Phase 5 feature definitions have canonical hashes');
select ok((select count(*) from compare_v2.formula_registry where formula_key in ('saves_ft_candidate_set','tackles_ft_candidate_set','offsides_ft_candidate_set','red_cards_ft_candidate_set') and formula_hash ~ '^[0-9a-f]{64}$')=4,'all Phase 5 formula definitions have canonical hashes');

select * from finish();
rollback;
