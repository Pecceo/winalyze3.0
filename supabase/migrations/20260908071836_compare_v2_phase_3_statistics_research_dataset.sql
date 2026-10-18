begin;

-- Phase 3 is intentionally local, sports-time and research-only.  These
-- tables must never be an input to availability-certified shadow, inference
-- or production paths.
create table compare_v2.research_statistics_imports (
  import_id uuid primary key default gen_random_uuid(),
  source_relation text not null default 'public.match_statistics'
    check (source_relation = 'public.match_statistics'),
  extraction_method text not null check (length(btrim(extraction_method)) > 0),
  source_export_sha256 text not null check (source_export_sha256 ~ '^[0-9a-f]{64}$'),
  exported_ft_row_count integer not null check (exported_ft_row_count >= 0),
  imported_local_ft_row_count integer not null check (imported_local_ft_row_count >= 0),
  unmatched_local_fixture_count integer not null check (unmatched_local_fixture_count >= 0),
  classification text not null default 'research_only' check (classification = 'research_only'),
  imported_at timestamptz not null default clock_timestamp()
);

create table compare_v2.research_statistics_dataset_runs (
  run_id uuid primary key default gen_random_uuid(),
  import_id uuid not null references compare_v2.research_statistics_imports(import_id) on delete restrict,
  metric_key text not null check (metric_key in ('SHOTS_FT','SOT_FT','CORNERS_FT')),
  max_fixture_kickoff timestamptz not null,
  source_relation text not null default 'public.match_statistics'
    check (source_relation = 'public.match_statistics'),
  dataset_hash text not null check (dataset_hash ~ '^[0-9a-f]{64}$'),
  coverage jsonb not null check (jsonb_typeof(coverage) = 'object'),
  classification text not null default 'research_only' check (classification = 'research_only'),
  created_at timestamptz not null default clock_timestamp(),
  unique (import_id, metric_key, max_fixture_kickoff)
);

create table compare_v2.research_statistics_dataset_rows (
  run_id uuid not null references compare_v2.research_statistics_dataset_runs(run_id) on delete restrict,
  fixture_id integer not null,
  kickoff timestamptz not null,
  league_id integer,
  season_id integer,
  home_team_id integer,
  away_team_id integer,
  target_home integer,
  target_away integer,
  eligible boolean not null,
  exclusion_reason text,
  all_six_targets_zero boolean not null,
  raw_statistic_hash text not null check (raw_statistic_hash ~ '^[0-9a-f]{64}$'),
  raw_source_relation text not null default 'public.match_statistics'
    check (raw_source_relation = 'public.match_statistics'),
  primary key (run_id, fixture_id),
  check ((eligible and exclusion_reason is null) or (not eligible and exclusion_reason is not null))
);
create index research_statistics_dataset_rows_temporal_idx
  on compare_v2.research_statistics_dataset_rows(run_id, kickoff, fixture_id);

create or replace function compare_v2.research_statistics_raw_hash(p_statistics public.match_statistics)
returns text language sql immutable strict security invoker
set search_path = pg_catalog, pg_temp
as $$
  select compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'fixture_id', p_statistics.fixture_id,
    'shots_home', p_statistics.shots_home,
    'shots_away', p_statistics.shots_away,
    'shots_on_target_home', p_statistics.shots_on_target_home,
    'shots_on_target_away', p_statistics.shots_on_target_away,
    'corners_home', p_statistics.corners_home,
    'corners_away', p_statistics.corners_away,
    'last_updated', p_statistics.last_updated
  ));
$$;

create or replace function compare_v2.materialize_statistics_sports_time_dataset(
  p_import_id uuid,
  p_metric_key text,
  p_max_fixture_kickoff timestamptz
) returns uuid
language plpgsql security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_run_id uuid := gen_random_uuid();
  v_dataset_hash text;
  v_coverage jsonb;
begin
  perform compare_v2.assert_source_allowed('public.fixtures');
  perform compare_v2.assert_source_allowed('public.match_statistics');
  if p_import_id is null or p_metric_key not in ('SHOTS_FT','SOT_FT','CORNERS_FT') or p_max_fixture_kickoff is null then
    raise exception using errcode = '22023', message = 'compare_v2.materialize_statistics_sports_time_dataset: import, supported metric and cutoff are required';
  end if;
  if not exists (select 1 from compare_v2.research_statistics_imports where import_id = p_import_id) then
    raise exception using errcode = '22023', message = 'compare_v2.materialize_statistics_sports_time_dataset: unknown research-only import';
  end if;

  with candidates as (
    select
      fixture.id as fixture_id, fixture.date as kickoff, fixture.league_id, fixture.season_id,
      fixture.home_team_id, fixture.away_team_id,
      statistics.shots_home, statistics.shots_away,
      statistics.shots_on_target_home, statistics.shots_on_target_away,
      statistics.corners_home, statistics.corners_away,
      coalesce(compare_v2.research_statistics_raw_hash(statistics), compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id', fixture.id, 'missing_match_statistics', true))) as raw_statistic_hash,
      statistics.fixture_id is not null as has_statistic_row
    from public.fixtures fixture
    left join public.match_statistics statistics on statistics.fixture_id = fixture.id
    where upper(coalesce(fixture.status, '')) = 'FT'
      and fixture.date < p_max_fixture_kickoff
  ), classified as (
    select *,
      has_statistic_row
        and shots_home = 0 and shots_away = 0
        and shots_on_target_home = 0 and shots_on_target_away = 0
        and corners_home = 0 and corners_away = 0 as all_six_targets_zero,
      case p_metric_key
        when 'SHOTS_FT' then shots_home
        when 'SOT_FT' then shots_on_target_home
        when 'CORNERS_FT' then corners_home
      end as target_home,
      case p_metric_key
        when 'SHOTS_FT' then shots_away
        when 'SOT_FT' then shots_on_target_away
        when 'CORNERS_FT' then corners_away
      end as target_away
    from candidates
  ), eligibility as (
    select *,
      case
        when not has_statistic_row then 'missing_match_statistics'
        when all_six_targets_zero then 'all_six_target_values_zero'
        when p_metric_key = 'SHOTS_FT' and (shots_home is null or shots_away is null) then 'missing_shots'
        when p_metric_key = 'SHOTS_FT' and (shots_home < 0 or shots_away < 0) then 'negative_shots'
        when p_metric_key = 'SOT_FT' and (shots_on_target_home is null or shots_on_target_away is null) then 'missing_sot'
        when p_metric_key = 'SOT_FT' and (shots_on_target_home < 0 or shots_on_target_away < 0) then 'negative_sot'
        when p_metric_key = 'SOT_FT' and (shots_home is null or shots_away is null) then 'missing_shots_for_sot_reconciliation'
        when p_metric_key = 'SOT_FT' and (shots_on_target_home > shots_home or shots_on_target_away > shots_away) then 'sot_exceeds_shots'
        when p_metric_key = 'CORNERS_FT' and (corners_home is null or corners_away is null) then 'missing_corners'
        when p_metric_key = 'CORNERS_FT' and (corners_home < 0 or corners_away < 0) then 'negative_corners'
        else null
      end as exclusion_reason
    from classified
  ), provenance as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'fixture_id', fixture_id,
      'raw_statistic_hash', coalesce(raw_statistic_hash, 'MISSING'),
      'eligible', exclusion_reason is null,
      'exclusion_reason', exclusion_reason
    ) order by fixture_id), '[]'::jsonb) as payload
    from eligibility
  )
  select compare_v2.canonical_jsonb_sha256(payload) into v_dataset_hash from provenance;

  with candidates as (
    select fixture.id as fixture_id, fixture.date as kickoff, fixture.league_id, fixture.season_id,
      statistics.fixture_id is not null as has_statistic_row,
      statistics.shots_home, statistics.shots_away, statistics.shots_on_target_home, statistics.shots_on_target_away,
      statistics.corners_home, statistics.corners_away
    from public.fixtures fixture left join public.match_statistics statistics on statistics.fixture_id = fixture.id
    where upper(coalesce(fixture.status, '')) = 'FT' and fixture.date < p_max_fixture_kickoff
  ), classified as (
    select *, has_statistic_row and shots_home=0 and shots_away=0 and shots_on_target_home=0 and shots_on_target_away=0 and corners_home=0 and corners_away=0 as all_six_targets_zero
    from candidates
  ), eligibility as (
    select *, case
      when not has_statistic_row then 'missing_match_statistics'
      when all_six_targets_zero then 'all_six_target_values_zero'
      when p_metric_key='SHOTS_FT' and (shots_home is null or shots_away is null) then 'missing_shots'
      when p_metric_key='SHOTS_FT' and (shots_home<0 or shots_away<0) then 'negative_shots'
      when p_metric_key='SOT_FT' and (shots_on_target_home is null or shots_on_target_away is null) then 'missing_sot'
      when p_metric_key='SOT_FT' and (shots_on_target_home<0 or shots_on_target_away<0) then 'negative_sot'
      when p_metric_key='SOT_FT' and (shots_home is null or shots_away is null) then 'missing_shots_for_sot_reconciliation'
      when p_metric_key='SOT_FT' and (shots_on_target_home>shots_home or shots_on_target_away>shots_away) then 'sot_exceeds_shots'
      when p_metric_key='CORNERS_FT' and (corners_home is null or corners_away is null) then 'missing_corners'
      when p_metric_key='CORNERS_FT' and (corners_home<0 or corners_away<0) then 'negative_corners'
      else null end as exclusion_reason
    from classified
  )
  select jsonb_build_object(
    'metric_key', p_metric_key,
    'source_relation', 'public.match_statistics',
    'ft_fixture_rows', sum(row_count),
    'matched_statistic_rows', coalesce(sum(row_count) filter (where has_statistic_row), 0),
    'eligible_rows', coalesce(sum(row_count) filter (where exclusion_reason is null), 0),
    'ineligible_rows', coalesce(sum(row_count) filter (where exclusion_reason is not null), 0),
    'all_six_targets_zero', coalesce(sum(row_count) filter (where all_six_targets_zero), 0),
    'exclusions', coalesce(jsonb_object_agg(exclusion_reason, row_count) filter (where exclusion_reason is not null), '{}'::jsonb)
  ) into v_coverage
  from (select exclusion_reason, all_six_targets_zero, has_statistic_row, count(*) as row_count from eligibility group by exclusion_reason, all_six_targets_zero, has_statistic_row) grouped;

  insert into compare_v2.research_statistics_dataset_runs(run_id, import_id, metric_key, max_fixture_kickoff, dataset_hash, coverage)
  values (v_run_id, p_import_id, p_metric_key, p_max_fixture_kickoff, v_dataset_hash, v_coverage);

  insert into compare_v2.research_statistics_dataset_rows(
    run_id, fixture_id, kickoff, league_id, season_id, home_team_id, away_team_id,
    target_home, target_away, eligible, exclusion_reason, all_six_targets_zero, raw_statistic_hash
  )
  with candidates as (
    select fixture.id as fixture_id, fixture.date as kickoff, fixture.league_id, fixture.season_id, fixture.home_team_id, fixture.away_team_id,
      statistics.shots_home, statistics.shots_away, statistics.shots_on_target_home, statistics.shots_on_target_away,
      statistics.corners_home, statistics.corners_away, coalesce(compare_v2.research_statistics_raw_hash(statistics), compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id', fixture.id, 'missing_match_statistics', true))) as raw_statistic_hash,
      statistics.fixture_id is not null as has_statistic_row
    from public.fixtures fixture left join public.match_statistics statistics on statistics.fixture_id = fixture.id
    where upper(coalesce(fixture.status, '')) = 'FT' and fixture.date < p_max_fixture_kickoff
  ), classified as (
    select *, has_statistic_row and shots_home=0 and shots_away=0 and shots_on_target_home=0 and shots_on_target_away=0 and corners_home=0 and corners_away=0 as all_six_targets_zero,
      case p_metric_key when 'SHOTS_FT' then shots_home when 'SOT_FT' then shots_on_target_home when 'CORNERS_FT' then corners_home end as target_home,
      case p_metric_key when 'SHOTS_FT' then shots_away when 'SOT_FT' then shots_on_target_away when 'CORNERS_FT' then corners_away end as target_away
    from candidates
  )
  select v_run_id, fixture_id, kickoff, league_id, season_id, home_team_id, away_team_id, target_home, target_away,
    exclusion_reason is null, exclusion_reason, all_six_targets_zero, raw_statistic_hash
  from (
    select *, case
      when not has_statistic_row then 'missing_match_statistics'
      when all_six_targets_zero then 'all_six_target_values_zero'
      when p_metric_key='SHOTS_FT' and (shots_home is null or shots_away is null) then 'missing_shots'
      when p_metric_key='SHOTS_FT' and (shots_home<0 or shots_away<0) then 'negative_shots'
      when p_metric_key='SOT_FT' and (shots_on_target_home is null or shots_on_target_away is null) then 'missing_sot'
      when p_metric_key='SOT_FT' and (shots_on_target_home<0 or shots_on_target_away<0) then 'negative_sot'
      when p_metric_key='SOT_FT' and (shots_home is null or shots_away is null) then 'missing_shots_for_sot_reconciliation'
      when p_metric_key='SOT_FT' and (shots_on_target_home>shots_home or shots_on_target_away>shots_away) then 'sot_exceeds_shots'
      when p_metric_key='CORNERS_FT' and (corners_home is null or corners_away is null) then 'missing_corners'
      when p_metric_key='CORNERS_FT' and (corners_home<0 or corners_away<0) then 'negative_corners'
      else null end as exclusion_reason
    from classified
  ) eligibility;
  return v_run_id;
end;
$$;

create or replace function compare_v2.statistics_sports_time_feature_provenance(
  p_run_id uuid,
  p_fixture_id integer
) returns table(
  fixture_id integer,
  metric_key text,
  kickoff timestamptz,
  historical_row_count integer,
  historical_fixture_set jsonb,
  historical_fixture_set_hash text
)
language plpgsql stable security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_target compare_v2.research_statistics_dataset_rows%rowtype; v_metric text;
begin
  select row.* into v_target
  from compare_v2.research_statistics_dataset_rows row
  where row.run_id = p_run_id and row.fixture_id = p_fixture_id;
  if not found then
    raise exception using errcode = '22023', message = 'compare_v2.statistics_sports_time_feature_provenance: target fixture is absent from run';
  end if;
  select run.metric_key into v_metric from compare_v2.research_statistics_dataset_runs run where run.run_id = p_run_id;
  return query
  with historical as (
    select dataset_row.fixture_id as historical_fixture_id, dataset_row.raw_statistic_hash
    from compare_v2.research_statistics_dataset_rows dataset_row
    where dataset_row.run_id = p_run_id and dataset_row.eligible and dataset_row.fixture_id <> p_fixture_id and dataset_row.kickoff < v_target.kickoff
  ), payload as (
    select coalesce(jsonb_agg(jsonb_build_object('fixture_id', historical_fixture_id, 'raw_statistic_hash', raw_statistic_hash) order by historical_fixture_id), '[]'::jsonb) as value
    from historical
  )
  select p_fixture_id, v_metric, v_target.kickoff, (select count(*)::integer from historical), value, compare_v2.canonical_jsonb_sha256(value)
  from payload;
end;
$$;

-- Registry entries describe candidates, not an approved model choice.
with definitions as (
  select * from (values
    ('shots_ft_point_in_time','1.0.0','Pre-kickoff sports-time team and league SHOTS_FT rates, using only eligible fixtures strictly before target kickoff and excluding the target fixture.','Incomplete/negative shots and all-six-zero anomalies are excluded only from SHOTS_FT; first observations use league/global shrinkage.'),
    ('sot_ft_point_in_time','1.0.0','Pre-kickoff sports-time team and league SOT_FT rates, using only eligible fixtures strictly before target kickoff and excluding the target fixture.','SOT null/negative, SOT>shots and all-six-zero anomalies are excluded only from SOT_FT; first observations use league/global shrinkage.'),
    ('corners_ft_point_in_time','1.0.0','Pre-kickoff sports-time team and league CORNERS_FT rates, using only eligible fixtures strictly before target kickoff and excluding the target fixture.','Incomplete/negative corners and all-six-zero anomalies are excluded only from CORNERS_FT; first observations use league/global shrinkage.')
  ) as item(feature_key, semantic_version, mathematical_definition, null_policy)
)
insert into compare_v2.feature_registry(feature_key, semantic_version, mathematical_definition, raw_source_contract, availability_policy, null_policy, feature_hash, code_commit)
select feature_key, semantic_version, mathematical_definition, array['public.fixtures','public.match_statistics']::text[],
  'Sports-time research only: fixture kickoff strictly precedes target kickoff; same-kickoff batches cannot observe one another; never availability-certified.', null_policy,
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('feature_key',feature_key,'semantic_version',semantic_version,'mathematical_definition',mathematical_definition,'raw_source_contract',to_jsonb(array['public.fixtures','public.match_statistics']::text[]),'availability_policy','Sports-time research only: fixture kickoff strictly precedes target kickoff; same-kickoff batches cannot observe one another; never availability-certified.','null_policy',null_policy,'code_commit',null::text)), null
from definitions
on conflict (feature_key, semantic_version) do nothing;

with formulas as (
  select * from (values
    ('shots_ft_candidate_set','SHOTS_FT','shots_ft_point_in_time'),
    ('sot_ft_candidate_set','SOT_FT','sot_ft_point_in_time'),
    ('corners_ft_candidate_set','CORNERS_FT','corners_ft_point_in_time')
  ) as item(formula_key,target_key,feature_key)
), prepared as (
  select formula_key, target_key, feature_key, '1.0.0'::text as semantic_version,
    compare_v2.canonical_jsonb_sha256(jsonb_build_object('candidate_families',jsonb_build_array('Poisson','Negative Binomial','SOT conditional-on-SHOTS where applicable'),'selection','temporal_cv_calibration_ablation_stability')) as config_hash
  from formulas
)
insert into compare_v2.formula_registry(formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config_hash,formula_hash,artifact_hash,code_commit)
select formula_key, semantic_version, target_key, 'candidate_set', jsonb_build_array(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0')),
  'Research-only walk-forward. Candidate set has no selected model, no shadow/inference/production permission.', config_hash,
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('formula_key',formula_key,'semantic_version',semantic_version,'target_key',target_key,'model_family','candidate_set','input_feature_versions',jsonb_build_array(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0')),'temporal_policy','Research-only walk-forward. Candidate set has no selected model, no shadow/inference/production permission.','config_hash',config_hash,'artifact_hash',null::text,'code_commit',null::text)), null, null
from prepared
on conflict (formula_key, semantic_version) do nothing;

insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'feature',feature_key,semantic_version,'submitted',feature_hash,'Phase 3 research-only sports-time definition'
from compare_v2.feature_registry registry
where feature_key in ('shots_ft_point_in_time','sot_ft_point_in_time','corners_ft_point_in_time')
  and not exists (select 1 from compare_v2.definition_lifecycle_events event where event.definition_kind='feature' and event.definition_key=registry.feature_key and event.semantic_version=registry.semantic_version and event.event_type='submitted');
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'feature',feature_key,semantic_version,'approved',feature_hash,'Approved only for local sports-time research'
from compare_v2.feature_registry registry
where feature_key in ('shots_ft_point_in_time','sot_ft_point_in_time','corners_ft_point_in_time')
  and not exists (select 1 from compare_v2.definition_lifecycle_events event where event.definition_kind='feature' and event.definition_key=registry.feature_key and event.semantic_version=registry.semantic_version and event.event_type='approved');
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'formula',formula_key,semantic_version,'submitted',formula_hash,'Candidate registry only; no selected model'
from compare_v2.formula_registry registry
where formula_key in ('shots_ft_candidate_set','sot_ft_candidate_set','corners_ft_candidate_set')
  and not exists (select 1 from compare_v2.definition_lifecycle_events event where event.definition_kind='formula' and event.definition_key=registry.formula_key and event.semantic_version=registry.semantic_version and event.event_type='submitted');

create trigger trg_research_statistics_imports_immutable_update before update on compare_v2.research_statistics_imports for each row execute function compare_v2.reject_mutation();
create trigger trg_research_statistics_imports_immutable_delete before delete on compare_v2.research_statistics_imports for each row execute function compare_v2.reject_mutation();
create trigger trg_research_statistics_dataset_runs_immutable_update before update on compare_v2.research_statistics_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_statistics_dataset_runs_immutable_delete before delete on compare_v2.research_statistics_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_statistics_dataset_rows_immutable_update before update on compare_v2.research_statistics_dataset_rows for each row execute function compare_v2.reject_mutation();
create trigger trg_research_statistics_dataset_rows_immutable_delete before delete on compare_v2.research_statistics_dataset_rows for each row execute function compare_v2.reject_mutation();
revoke all on compare_v2.research_statistics_imports, compare_v2.research_statistics_dataset_runs, compare_v2.research_statistics_dataset_rows from public, anon, authenticated;
revoke execute on function compare_v2.research_statistics_raw_hash(public.match_statistics), compare_v2.materialize_statistics_sports_time_dataset(uuid,text,timestamptz), compare_v2.statistics_sports_time_feature_provenance(uuid,integer) from public, anon, authenticated;
grant all on compare_v2.research_statistics_imports, compare_v2.research_statistics_dataset_runs, compare_v2.research_statistics_dataset_rows to service_role;
grant execute on function compare_v2.materialize_statistics_sports_time_dataset(uuid,text,timestamptz), compare_v2.statistics_sports_time_feature_provenance(uuid,integer) to service_role;
alter table compare_v2.research_statistics_imports enable row level security;
alter table compare_v2.research_statistics_dataset_runs enable row level security;
alter table compare_v2.research_statistics_dataset_rows enable row level security;
comment on table compare_v2.research_statistics_dataset_runs is 'Local research-only sports-time snapshots for SHOTS_FT, SOT_FT and CORNERS_FT. Not an availability-certified, shadow, inference or production input.';

commit;
