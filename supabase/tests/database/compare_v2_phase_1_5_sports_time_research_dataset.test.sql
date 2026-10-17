begin;
select plan(12);

insert into public.leagues(id,name) values(901,'Research League');
insert into public.seasons(id,league_id,name) values(902,901,'Research Season');
insert into public.teams(id,name) values(1001,'Research Team 1'),(1002,'Research Team 2'),(1003,'Research Team 3'),(1004,'Research Team 4');

insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status,score_home,score_away,last_updated) values
 (991501,901,902,1001,1002,'2024-01-01T18:00:00Z','FT',2,1,'2024-01-01T20:00:00Z'),
 (991502,901,902,1003,1004,'2024-01-02T18:00:00Z','FT',0,0,'2024-01-02T20:00:00Z'),
 (991503,901,902,1001,1004,'2024-01-03T18:00:00Z','AET',3,2,'2024-01-03T21:00:00Z'),
 (991504,901,902,1002,1003,'2024-02-01T18:00:00Z','FT',1,0,'2024-02-01T20:00:00Z');

create temp table research_run(run_id uuid);
insert into research_run select compare_v2.materialize_goal_ft_90_sports_time_dataset('2024-01-10T00:00:00Z');
select is((select dataset_classification from compare_v2.research_goal_dataset_runs where run_id=(select run_id from research_run)),'research_only','dataset run is permanently research_only');
select is((select count(*)::integer from compare_v2.research_goal_dataset_rows where run_id=(select run_id from research_run)),2,'only FT rows before cutoff enter dataset');
select is((select one_x_two_ft_90 from compare_v2.research_goal_dataset_rows where run_id=(select run_id from research_run) and fixture_id=991501),'H','GOAL_FT_90 produces matching home 1X2 label');
select is((select one_x_two_ft_90 from compare_v2.research_goal_dataset_rows where run_id=(select run_id from research_run) and fixture_id=991502),'D','GOAL_FT_90 produces matching draw 1X2 label');
select is((select coverage->>'eligible_goal_ft_90_rows' from compare_v2.research_goal_dataset_runs where run_id=(select run_id from research_run)),'2','coverage records eligible rows');
select is((select coverage->>'excluded_non_ft_or_missing_score' from compare_v2.research_goal_dataset_runs where run_id=(select run_id from research_run)),'1','coverage records excluded AET row');
select ok((select run.dataset_hash=(select compare_v2.canonical_jsonb_sha256(coalesce(jsonb_agg(jsonb_build_object('fixture_id',fixture_id,'raw_fixture_hash',raw_fixture_hash) order by fixture_id),'[]'::jsonb)) from compare_v2.research_goal_dataset_rows where run_id=run.run_id) from compare_v2.research_goal_dataset_runs run where run.run_id=(select run_id from research_run)),'dataset provenance hash is reproducible from exact row provenance');
select is((select train_rows from compare_v2.validate_goal_ft_90_sports_time_split((select run_id from research_run),'2024-01-02T00:00:00Z','2024-01-10T00:00:00Z')),1,'temporal validation training fold has only earlier fixture');
select is((select validation_rows from compare_v2.validate_goal_ft_90_sports_time_split((select run_id from research_run),'2024-01-02T00:00:00Z','2024-01-10T00:00:00Z')),1,'temporal validation validation fold has only later fixture');
select is((select no_temporal_overlap from compare_v2.validate_goal_ft_90_sports_time_split((select run_id from research_run),'2024-01-02T00:00:00Z','2024-01-10T00:00:00Z')),true,'temporal split proves no train/validation overlap');
select throws_ok($$ update compare_v2.research_goal_dataset_runs set dataset_hash='0000000000000000000000000000000000000000000000000000000000000000' where run_id=(select run_id from research_run) $$,'P0001','compare_v2: research_goal_dataset_runs is append-only','research snapshot cannot be rewritten');
select ok(not has_function_privilege('authenticated','compare_v2.materialize_goal_ft_90_sports_time_dataset(timestamp with time zone)'::regprocedure,'EXECUTE'),'research materialization is not client-accessible');
select * from finish();
rollback;
