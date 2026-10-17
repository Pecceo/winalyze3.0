begin;
select plan(10);

insert into public.leagues(id,name) values (980001,'Phase 6.1 synthetic league');
insert into public.leagues(id,name) values (609,'Phase 6.1 excluded synthetic league') on conflict (id) do nothing;
insert into public.seasons(id,league_id,name) values (980001,980001,'Phase 6.1 synthetic season');
insert into public.teams(id,name,league_id)
select id,format('Phase 6.1 synthetic team %s',id),980001
from generate_series(980011,980020) as id;

insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status,score_home,score_away,ht_home,ht_away,last_updated) values
  (980000001,980001,980001,980011,980012,'1999-01-01 12:00:00+00','FT',1,0,0,0,'1999-01-01 14:00:00+00'),
  (980000002,980001,980001,980013,980014,'1999-01-01 12:00:00+00','FT',1,1,1,0,'1999-01-01 14:00:00+00'),
  (980000003,609,980001,980015,980016,'1999-01-02 12:00:00+00','FT',1,0,0,0,'1999-01-02 14:00:00+00'),
  (980000004,980001,980001,980017,980018,'1999-01-03 12:00:00+00','FT',0,1,1,0,'1999-01-03 14:00:00+00'),
  (980000005,980001,980001,980019,980020,'1999-01-04 12:00:00+00','NS',null,null,null,null,'1999-01-04 14:00:00+00');

select compare_v2.materialize_goal_1h_sports_time_dataset('2000-01-01 00:00:00+00') as run_id \gset

select is((select count(*)::integer from compare_v2.research_goal_1h_dataset_rows where run_id=:'run_id'),2,'only valid FT raw HT labels in the future product universe are eligible');
select is((select count(*)::integer from compare_v2.research_goal_1h_dataset_rows where run_id=:'run_id' and fixture_id=980000003),0,'future product excluded league is absent from derived eligibility');
select is((select count(*)::integer from compare_v2.research_goal_1h_dataset_rows where run_id=:'run_id' and fixture_id=980000004),0,'HT greater than semantically valid FT is rejected');
select is((select ht_home_goals from compare_v2.research_goal_1h_dataset_rows where run_id=:'run_id' and fixture_id=980000001),0,'HT target is stored from raw HT rather than reconstructed from FT');
select is((select historical_row_count from compare_v2.goal_1h_historical_provenance(:'run_id',980000001)),0,'first target has zero historical labelled rows');
select is((select historical_row_count from compare_v2.goal_1h_historical_provenance(:'run_id',980000002)),0,'same-kickoff target is excluded from historical provenance');
select ok((select eligibility_policy_hash = compare_v2.canonical_jsonb_sha256(compare_v2.goal_1h_eligibility_policy()) from compare_v2.research_goal_1h_dataset_runs where run_id=:'run_id'),'policy SHA-256 is canonical');
select ok((select source_revision_set_hash ~ '^[0-9a-f]{64}$' and dataset_hash ~ '^[0-9a-f]{64}$' from compare_v2.research_goal_1h_dataset_runs where run_id=:'run_id'),'source revision set and dataset hashes are present');
select throws_ok(format('update compare_v2.research_goal_1h_dataset_rows set ht_home_goals=9 where run_id=%L and fixture_id=980000001',:'run_id'),'P0001','compare_v2: research_goal_1h_dataset_rows is append-only','derived HT rows are immutable');
select throws_ok(format('delete from compare_v2.research_goal_1h_dataset_runs where run_id=%L',:'run_id'),'P0001','compare_v2: research_goal_1h_dataset_runs is append-only','HT dataset runs are immutable');

select * from finish();
rollback;
