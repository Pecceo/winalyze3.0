begin;

-- Phase 6.1: immutable sports-time research snapshots for FIRST_HALF goals.
-- This schema is deliberately unable to certify availability, shadow, inference,
-- or production use. HT labels are raw fixture observations; FT only supplies a
-- semantic cross-check and is never used to reconstruct a halftime score.
create table compare_v2.research_goal_1h_dataset_runs (
  run_id uuid primary key default gen_random_uuid(),
  max_fixture_kickoff timestamptz not null,
  source_relation text not null default 'public.fixtures'
    check (source_relation = 'public.fixtures'),
  eligibility_contract_version text not null default '1.0.0'
    check (eligibility_contract_version = '1.0.0'),
  eligibility_policy_hash text not null check (eligibility_policy_hash ~ '^[0-9a-f]{64}$'),
  source_revision_set_hash text not null check (source_revision_set_hash ~ '^[0-9a-f]{64}$'),
  dataset_hash text not null check (dataset_hash ~ '^[0-9a-f]{64}$'),
  coverage jsonb not null check (jsonb_typeof(coverage) = 'object'),
  dataset_classification text not null default 'research_only'
    check (dataset_classification = 'research_only'),
  created_at timestamptz not null default clock_timestamp()
);

create table compare_v2.research_goal_1h_dataset_rows (
  run_id uuid not null references compare_v2.research_goal_1h_dataset_runs(run_id) on delete restrict,
  fixture_id integer not null,
  kickoff timestamptz not null,
  league_id integer not null,
  season_id integer not null,
  home_team_id integer not null,
  away_team_id integer not null,
  ht_home_goals integer not null check (ht_home_goals >= 0),
  ht_away_goals integer not null check (ht_away_goals >= 0),
  one_x_two_ht text not null check (one_x_two_ht in ('H','D','A')),
  raw_source_relation text not null default 'public.fixtures'
    check (raw_source_relation = 'public.fixtures'),
  raw_fixture_hash text not null check (raw_fixture_hash ~ '^[0-9a-f]{64}$'),
  ft_semantics_cross_check text not null default 'FT_STATUS_IMPUTED_REGULATION_90'
    check (ft_semantics_cross_check = 'FT_STATUS_IMPUTED_REGULATION_90'),
  primary key (run_id, fixture_id)
);
create index research_goal_1h_dataset_rows_temporal_idx
  on compare_v2.research_goal_1h_dataset_rows(run_id, kickoff, fixture_id);
create index research_goal_1h_dataset_rows_league_season_idx
  on compare_v2.research_goal_1h_dataset_rows(run_id, league_id, season_id, kickoff, fixture_id);

create or replace function compare_v2.goal_1h_eligibility_policy()
returns jsonb language sql immutable security invoker
set search_path=pg_catalog,pg_temp
as $$
  select jsonb_build_object(
    'contract_version','1.0.0',
    'target_period','FIRST_HALF',
    'label_source','public.fixtures.ht_home,public.fixtures.ht_away',
    'label_rule','raw HT values only; FT is never used to reconstruct HT',
    'fixture_status','FT only',
    'required_identifiers',jsonb_build_array('league_id','season_id','home_team_id','away_team_id'),
    'required_raw_scores',jsonb_build_array('ht_home','ht_away','score_home','score_away'),
    'score_constraints',jsonb_build_array('HT >= 0','FT >= 0','HT_HOME <= FT_HOME','HT_AWAY <= FT_AWAY'),
    'future_product_league_exclusions',jsonb_build_array(609,27,390,486),
    'dataset_classification','research_only'
  );
$$;

create or replace function compare_v2.research_goal_1h_raw_fixture(p_fixture public.fixtures)
returns jsonb language sql immutable strict security invoker
set search_path=pg_catalog,pg_temp
as $$
  select jsonb_build_object(
    'fixture_id',p_fixture.id,
    'league_id',p_fixture.league_id,
    'season_id',p_fixture.season_id,
    'home_team_id',p_fixture.home_team_id,
    'away_team_id',p_fixture.away_team_id,
    'kickoff',p_fixture.date,
    'status',p_fixture.status,
    'ht_home',p_fixture.ht_home,
    'ht_away',p_fixture.ht_away,
    'score_home',p_fixture.score_home,
    'score_away',p_fixture.score_away,
    'last_updated',p_fixture.last_updated
  );
$$;

create or replace function compare_v2.materialize_goal_1h_sports_time_dataset(p_max_fixture_kickoff timestamptz)
returns uuid language plpgsql security invoker
set search_path=compare_v2,public,pg_temp
as $$
declare
  v_run_id uuid := gen_random_uuid();
  v_policy_hash text := compare_v2.canonical_jsonb_sha256(compare_v2.goal_1h_eligibility_policy());
  v_source_revision_set_hash text;
  v_dataset_hash text;
  v_coverage jsonb;
begin
  perform compare_v2.assert_source_allowed('public.fixtures');
  if p_max_fixture_kickoff is null then
    raise exception using errcode='22023', message='compare_v2.materialize_goal_1h_sports_time_dataset: max_fixture_kickoff is required';
  end if;

  with eligible as (
    select fixture.id,
      compare_v2.canonical_jsonb_sha256(compare_v2.research_goal_1h_raw_fixture(fixture)) as raw_fixture_hash
    from public.fixtures fixture
    where fixture.date < p_max_fixture_kickoff
      and upper(coalesce(fixture.status,'')) = 'FT'
      and fixture.league_id not in (609,27,390,486)
      and fixture.league_id is not null and fixture.season_id is not null
      and fixture.home_team_id is not null and fixture.away_team_id is not null
      and fixture.ht_home is not null and fixture.ht_away is not null
      and fixture.score_home is not null and fixture.score_away is not null
      and fixture.ht_home >= 0 and fixture.ht_away >= 0
      and fixture.score_home >= 0 and fixture.score_away >= 0
      and fixture.ht_home <= fixture.score_home and fixture.ht_away <= fixture.score_away
  )
  select compare_v2.canonical_jsonb_sha256(
    coalesce(jsonb_agg(jsonb_build_object('fixture_id',id,'raw_fixture_hash',raw_fixture_hash) order by id),'[]'::jsonb)
  ) into v_source_revision_set_hash from eligible;

  v_dataset_hash := compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'eligibility_policy_hash',v_policy_hash,
    'source_revision_set_hash',v_source_revision_set_hash
  ));

  select jsonb_build_object(
    'source_relation','public.fixtures',
    'target_period','FIRST_HALF',
    'raw_fixtures_before_cutoff',(select count(*) from public.fixtures where date < p_max_fixture_kickoff),
    'ft_rows_before_product_exclusions',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT'),
    'excluded_future_product_universe',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id in (609,27,390,486)),
    'excluded_missing_or_invalid_ht',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id not in (609,27,390,486) and (ht_home is null or ht_away is null or ht_home < 0 or ht_away < 0)),
    'excluded_missing_or_invalid_ft_cross_check',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id not in (609,27,390,486) and (score_home is null or score_away is null or score_home < 0 or score_away < 0)),
    'excluded_ht_exceeds_semantically_valid_ft',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id not in (609,27,390,486) and ht_home is not null and ht_away is not null and score_home is not null and score_away is not null and ht_home >= 0 and ht_away >= 0 and score_home >= 0 and score_away >= 0 and (ht_home > score_home or ht_away > score_away)),
    'excluded_missing_identifiers',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id not in (609,27,390,486) and (league_id is null or season_id is null or home_team_id is null or away_team_id is null)),
    'eligible_rows',(select count(*) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id not in (609,27,390,486) and league_id is not null and season_id is not null and home_team_id is not null and away_team_id is not null and ht_home is not null and ht_away is not null and score_home is not null and score_away is not null and ht_home >= 0 and ht_away >= 0 and score_home >= 0 and score_away >= 0 and ht_home <= score_home and ht_away <= score_away),
    'league_seasons',(select count(distinct (league_id,season_id)) from public.fixtures where date < p_max_fixture_kickoff and upper(coalesce(status,''))='FT' and league_id not in (609,27,390,486) and league_id is not null and season_id is not null and home_team_id is not null and away_team_id is not null and ht_home is not null and ht_away is not null and score_home is not null and score_away is not null and ht_home >= 0 and ht_away >= 0 and score_home >= 0 and score_away >= 0 and ht_home <= score_home and ht_away <= score_away),
    'future_product_league_exclusions',jsonb_build_array(609,27,390,486),
    'ft_cross_check','FT status/score is used only to reject inconsistent raw HT observations; it is never used to derive the target'
  ) into v_coverage;

  insert into compare_v2.research_goal_1h_dataset_runs(
    run_id,max_fixture_kickoff,eligibility_policy_hash,source_revision_set_hash,dataset_hash,coverage
  ) values (
    v_run_id,p_max_fixture_kickoff,v_policy_hash,v_source_revision_set_hash,v_dataset_hash,v_coverage
  );

  insert into compare_v2.research_goal_1h_dataset_rows(
    run_id,fixture_id,kickoff,league_id,season_id,home_team_id,away_team_id,ht_home_goals,ht_away_goals,one_x_two_ht,raw_fixture_hash
  )
  select v_run_id,fixture.id,fixture.date,fixture.league_id,fixture.season_id,fixture.home_team_id,fixture.away_team_id,
    fixture.ht_home::integer,fixture.ht_away::integer,
    case when fixture.ht_home > fixture.ht_away then 'H' when fixture.ht_home = fixture.ht_away then 'D' else 'A' end,
    compare_v2.canonical_jsonb_sha256(compare_v2.research_goal_1h_raw_fixture(fixture))
  from public.fixtures fixture
  where fixture.date < p_max_fixture_kickoff
    and upper(coalesce(fixture.status,'')) = 'FT'
    and fixture.league_id not in (609,27,390,486)
    and fixture.league_id is not null and fixture.season_id is not null
    and fixture.home_team_id is not null and fixture.away_team_id is not null
    and fixture.ht_home is not null and fixture.ht_away is not null
    and fixture.score_home is not null and fixture.score_away is not null
    and fixture.ht_home >= 0 and fixture.ht_away >= 0
    and fixture.score_home >= 0 and fixture.score_away >= 0
    and fixture.ht_home <= fixture.score_home and fixture.ht_away <= fixture.score_away;
  return v_run_id;
end;
$$;

create or replace function compare_v2.goal_1h_historical_provenance(p_run_id uuid,p_fixture_id integer)
returns table(
  source_revision_set_hash text,
  target_raw_fixture_hash text,
  historical_row_count integer,
  target_schedule_present boolean
)
language sql stable security invoker
set search_path=compare_v2,pg_temp
as $$
  select run.source_revision_set_hash,
    target.raw_fixture_hash,
    count(history.fixture_id)::integer,
    target.fixture_id is not null
  from compare_v2.research_goal_1h_dataset_runs run
  join compare_v2.research_goal_1h_dataset_rows target on target.run_id=run.run_id and target.fixture_id=p_fixture_id
  left join compare_v2.research_goal_1h_dataset_rows history on history.run_id=target.run_id
    and history.kickoff < target.kickoff
  where run.run_id=p_run_id
  group by run.source_revision_set_hash,target.raw_fixture_hash,target.fixture_id;
$$;

-- Feature and candidate formula definitions are immutable. Artifacts, model
-- selection, calibration, shadow, and production are intentionally absent.
insert into compare_v2.feature_registry(
  feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy,feature_hash,code_commit
)
select feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy,
  compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'feature_key',feature_key,'semantic_version',semantic_version,'mathematical_definition',mathematical_definition,
    'raw_source_contract',to_jsonb(raw_source_contract),'availability_policy',availability_policy,'null_policy',null_policy,'code_commit',null::text
  )),null
from (values (
  'goal_1h_prematch_history','1.0.0',
  'For fixture f at kickoff t, feature states are global, league, and venue-specific team HT goal counts computed only from eligible fixtures ordered strictly before (t,f.fixture_id); fixtures at the same kickoff are scored before their batch state is updated.',
  array['public.fixtures.ht_home','public.fixtures.ht_away','public.fixtures.date','public.fixtures.status','public.fixtures.league_id','public.fixtures.season_id','public.fixtures.home_team_id','public.fixtures.away_team_id']::text[],
  'sports-time research-only: raw fixture results strictly prior to target kickoff/batch; not availability-certified.',
  'Targets or identifiers missing, negative, semantically inconsistent with valid FT, or outside future product league universe are ineligible; history has no synthetic imputation.'
)) as definition(feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy)
where not exists (
  select 1 from compare_v2.feature_registry existing where existing.feature_key=definition.feature_key and existing.semantic_version=definition.semantic_version
);

insert into compare_v2.formula_registry(
  formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config_hash,formula_hash,artifact_hash,code_commit
)
select formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,
  compare_v2.canonical_jsonb_sha256(config),
  compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'formula_key',formula_key,'semantic_version',semantic_version,'target_key',target_key,'model_family',model_family,
    'input_feature_versions',input_feature_versions,'temporal_policy',temporal_policy,
    'config_hash',compare_v2.canonical_jsonb_sha256(config),'artifact_hash',null::text,'code_commit',null::text
  )),null,null
from (values
  ('goal_1h_generative_candidate','1.0.0','HT_HOME_GOALS,HT_AWAY_GOALS','independent_poisson_ridge_candidate',jsonb_build_array(jsonb_build_object('feature_key','goal_1h_prematch_history','semantic_version','1.0.0')),'strict sports-time pre-match expanding-window candidate; no FT-to-HT conversion; model selection only from development OOF.',jsonb_build_object('target_period','FIRST_HALF','distribution','independent home/away Poisson','selection','nested temporal CV')),
  ('goal_1h_direct_1x2_candidate','1.0.0','1X2_HT','multinomial_logistic_ridge_candidate',jsonb_build_array(jsonb_build_object('feature_key','goal_1h_prematch_history','semantic_version','1.0.0')),'strict sports-time pre-match expanding-window candidate; only discriminates HT 1X2 and cannot produce goal O/U probabilities.',jsonb_build_object('target_period','FIRST_HALF','distribution','softmax H/D/A','selection','nested temporal CV'))
) as definition(formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config)
where not exists (
  select 1 from compare_v2.formula_registry existing where existing.formula_key=definition.formula_key and existing.semantic_version=definition.semantic_version
);

create trigger trg_research_goal_1h_dataset_runs_immutable_update
  before update on compare_v2.research_goal_1h_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_goal_1h_dataset_runs_immutable_delete
  before delete on compare_v2.research_goal_1h_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_goal_1h_dataset_rows_immutable_update
  before update on compare_v2.research_goal_1h_dataset_rows for each row execute function compare_v2.reject_mutation();
create trigger trg_research_goal_1h_dataset_rows_immutable_delete
  before delete on compare_v2.research_goal_1h_dataset_rows for each row execute function compare_v2.reject_mutation();

revoke all on compare_v2.research_goal_1h_dataset_runs,compare_v2.research_goal_1h_dataset_rows from public,anon,authenticated;
revoke execute on function compare_v2.goal_1h_eligibility_policy(),compare_v2.research_goal_1h_raw_fixture(public.fixtures),compare_v2.materialize_goal_1h_sports_time_dataset(timestamptz),compare_v2.goal_1h_historical_provenance(uuid,integer) from public,anon,authenticated;
grant all on compare_v2.research_goal_1h_dataset_runs,compare_v2.research_goal_1h_dataset_rows to service_role;
grant execute on function compare_v2.materialize_goal_1h_sports_time_dataset(timestamptz),compare_v2.goal_1h_historical_provenance(uuid,integer) to service_role;
alter table compare_v2.research_goal_1h_dataset_runs enable row level security;
alter table compare_v2.research_goal_1h_dataset_rows enable row level security;

comment on table compare_v2.research_goal_1h_dataset_runs is 'Phase 6.1 FIRST_HALF raw-score sports-time snapshots. Research-only: forbidden from availability-certified, shadow, inference, and production use.';
comment on table compare_v2.research_goal_1h_dataset_rows is 'Immutable eligible HT labels from raw fixtures. FT score is a semantic consistency check only and never constructs the HT target.';

commit;
