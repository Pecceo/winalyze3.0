begin;

-- Phase 4 is a separate, immutable sports-time import.  It intentionally
-- does not mutate Phase 1.5 or Phase 3 source snapshots, which are frozen.
create table compare_v2.research_phase4_imports (
  import_id uuid primary key default gen_random_uuid(),
  source_fixtures_relation text not null default 'public.fixtures'
    check (source_fixtures_relation = 'public.fixtures'),
  source_statistics_relation text not null default 'public.match_statistics'
    check (source_statistics_relation = 'public.match_statistics'),
  source_leagues_relation text not null default 'public.leagues'
    check (source_leagues_relation = 'public.leagues'),
  extraction_method text not null check (length(btrim(extraction_method)) > 0),
  fixtures_export_sha256 text not null check (fixtures_export_sha256 ~ '^[0-9a-f]{64}$'),
  statistics_export_sha256 text not null check (statistics_export_sha256 ~ '^[0-9a-f]{64}$'),
  league_catalog_export_sha256 text not null check (league_catalog_export_sha256 ~ '^[0-9a-f]{64}$'),
  source_revision_set_hash text not null check (source_revision_set_hash ~ '^[0-9a-f]{64}$'),
  exported_ft_fixture_count integer not null check (exported_ft_fixture_count >= 0),
  exported_statistics_row_count integer not null check (exported_statistics_row_count >= 0),
  exported_league_count integer not null check (exported_league_count >= 0),
  classification text not null default 'research_only' check (classification = 'research_only'),
  imported_at timestamptz not null default clock_timestamp()
);

create table compare_v2.research_phase4_raw_leagues (
  import_id uuid not null references compare_v2.research_phase4_imports(import_id) on delete restrict,
  league_id integer not null,
  league_name text not null check (length(btrim(league_name)) > 0),
  country integer,
  raw_league_hash text not null check (raw_league_hash ~ '^[0-9a-f]{64}$'),
  primary key (import_id, league_id)
);

create table compare_v2.research_phase4_raw_fixtures (
  import_id uuid not null references compare_v2.research_phase4_imports(import_id) on delete restrict,
  fixture_id integer not null,
  kickoff timestamptz not null,
  league_id integer not null,
  season_id integer,
  home_team_id integer,
  away_team_id integer,
  status text not null check (status = 'FT'),
  raw_fixture_hash text not null check (raw_fixture_hash ~ '^[0-9a-f]{64}$'),
  primary key (import_id, fixture_id),
  foreign key (import_id, league_id)
    references compare_v2.research_phase4_raw_leagues(import_id, league_id) on delete restrict
);
create index research_phase4_raw_fixtures_temporal_idx
  on compare_v2.research_phase4_raw_fixtures(import_id, kickoff, fixture_id);

create table compare_v2.research_phase4_raw_statistics (
  import_id uuid not null,
  fixture_id integer not null,
  fouls_home integer,
  fouls_away integer,
  yellow_cards_home integer,
  yellow_cards_away integer,
  possession_home integer,
  possession_away integer,
  last_updated timestamptz,
  raw_statistic_hash text not null check (raw_statistic_hash ~ '^[0-9a-f]{64}$'),
  primary key (import_id, fixture_id),
  foreign key (import_id, fixture_id)
    references compare_v2.research_phase4_raw_fixtures(import_id, fixture_id) on delete restrict
);

create table compare_v2.research_phase4_dataset_runs (
  run_id uuid primary key default gen_random_uuid(),
  import_id uuid not null references compare_v2.research_phase4_imports(import_id) on delete restrict,
  metric_key text not null check (metric_key in ('FOULS_FT', 'YELLOW_CARDS_FT', 'POSSESSION_FT')),
  max_fixture_kickoff timestamptz not null,
  dataset_hash text not null check (dataset_hash ~ '^[0-9a-f]{64}$'),
  coverage jsonb not null check (jsonb_typeof(coverage) = 'object'),
  classification text not null default 'research_only' check (classification = 'research_only'),
  created_at timestamptz not null default clock_timestamp(),
  unique (import_id, metric_key, max_fixture_kickoff)
);

create table compare_v2.research_phase4_dataset_rows (
  run_id uuid not null references compare_v2.research_phase4_dataset_runs(run_id) on delete restrict,
  fixture_id integer not null,
  kickoff timestamptz not null,
  league_id integer not null,
  league_name text not null,
  season_id integer,
  home_team_id integer,
  away_team_id integer,
  target_home integer,
  target_away integer,
  eligible boolean not null,
  exclusion_reason text,
  raw_fixture_hash text not null check (raw_fixture_hash ~ '^[0-9a-f]{64}$'),
  raw_statistic_hash text not null check (raw_statistic_hash ~ '^[0-9a-f]{64}$'),
  raw_league_hash text not null check (raw_league_hash ~ '^[0-9a-f]{64}$'),
  primary key (run_id, fixture_id),
  check ((eligible and exclusion_reason is null) or (not eligible and exclusion_reason is not null))
);
create index research_phase4_dataset_rows_temporal_idx
  on compare_v2.research_phase4_dataset_rows(run_id, kickoff, fixture_id);

create or replace function compare_v2.research_phase4_raw_fixture_hash(
  p_fixture_id integer, p_kickoff timestamptz, p_league_id integer, p_season_id integer,
  p_home_team_id integer, p_away_team_id integer, p_status text
) returns text language sql immutable
set search_path = pg_catalog, pg_temp
as $$
  select compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'fixture_id', p_fixture_id, 'kickoff', p_kickoff, 'league_id', p_league_id,
    'season_id', p_season_id, 'home_team_id', p_home_team_id,
    'away_team_id', p_away_team_id, 'status', p_status
  ));
$$;

create or replace function compare_v2.research_phase4_raw_statistics_hash(
  p_fixture_id integer, p_fouls_home integer, p_fouls_away integer,
  p_yellow_home integer, p_yellow_away integer, p_possession_home integer,
  p_possession_away integer, p_last_updated timestamptz
) returns text language sql immutable
set search_path = pg_catalog, pg_temp
as $$
  select compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'fixture_id', p_fixture_id, 'fouls_home', p_fouls_home, 'fouls_away', p_fouls_away,
    'yellow_cards_home', p_yellow_home, 'yellow_cards_away', p_yellow_away,
    'possession_home', p_possession_home, 'possession_away', p_possession_away,
    'last_updated', p_last_updated
  ));
$$;

create or replace function compare_v2.research_phase4_raw_league_hash(
  p_league_id integer, p_league_name text, p_country integer
) returns text language sql immutable
set search_path = pg_catalog, pg_temp
as $$
  select compare_v2.canonical_jsonb_sha256(jsonb_build_object(
    'league_id', p_league_id, 'league_name', p_league_name, 'country', p_country
  ));
$$;

create or replace function compare_v2.assert_phase4_import_complete(p_import_id uuid)
returns void language plpgsql stable security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_import compare_v2.research_phase4_imports%rowtype;
begin
  select * into v_import from compare_v2.research_phase4_imports where import_id = p_import_id;
  if not found then
    raise exception using errcode = '22023', message = 'compare_v2.assert_phase4_import_complete: unknown import';
  end if;
  if (select count(*) from compare_v2.research_phase4_raw_fixtures where import_id = p_import_id) <> v_import.exported_ft_fixture_count
    or (select count(*) from compare_v2.research_phase4_raw_statistics where import_id = p_import_id) <> v_import.exported_statistics_row_count
    or (select count(*) from compare_v2.research_phase4_raw_leagues where import_id = p_import_id) <> v_import.exported_league_count then
    raise exception using errcode = '22023', message = 'compare_v2.assert_phase4_import_complete: raw counts do not match the immutable import manifest';
  end if;
end;
$$;

create or replace function compare_v2.phase4_canonical_league_mapping_mismatches(p_import_id uuid)
returns table(league_id integer, imported_name text, imported_country integer, local_name text, local_country integer)
language sql stable security invoker
set search_path = compare_v2, public, pg_temp
as $$
  select raw.league_id, raw.league_name, raw.country, local.name, local.country
  from compare_v2.research_phase4_raw_leagues raw
  left join public.leagues local on local.id = raw.league_id
  where raw.import_id = p_import_id
    and (local.id is null or local.name is distinct from raw.league_name or local.country is distinct from raw.country)
  order by raw.league_id;
$$;

create or replace function compare_v2.materialize_phase4_sports_time_dataset(
  p_import_id uuid, p_metric_key text, p_max_fixture_kickoff timestamptz
) returns uuid
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_run_id uuid := gen_random_uuid(); v_dataset_hash text; v_coverage jsonb;
begin
  if p_import_id is null or p_metric_key not in ('FOULS_FT', 'YELLOW_CARDS_FT', 'POSSESSION_FT') or p_max_fixture_kickoff is null then
    raise exception using errcode = '22023', message = 'compare_v2.materialize_phase4_sports_time_dataset: import, supported metric and cutoff are required';
  end if;
  perform compare_v2.assert_phase4_import_complete(p_import_id);
  if exists (select 1 from compare_v2.phase4_canonical_league_mapping_mismatches(p_import_id)) then
    raise exception using errcode = '22023', message = 'compare_v2.materialize_phase4_sports_time_dataset: canonical league mapping mismatch';
  end if;

  with classified as (
    select fixture.fixture_id, fixture.kickoff, fixture.league_id, league.league_name, fixture.season_id,
      fixture.home_team_id, fixture.away_team_id, fixture.raw_fixture_hash, league.raw_league_hash,
      coalesce(statistics.raw_statistic_hash, compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id', fixture.fixture_id, 'missing_phase4_statistics', true))) as raw_statistic_hash,
      statistics.fixture_id is not null as has_statistics,
      statistics.fouls_home, statistics.fouls_away, statistics.yellow_cards_home, statistics.yellow_cards_away,
      statistics.possession_home, statistics.possession_away,
      case p_metric_key when 'FOULS_FT' then statistics.fouls_home when 'YELLOW_CARDS_FT' then statistics.yellow_cards_home when 'POSSESSION_FT' then statistics.possession_home end as target_home,
      case p_metric_key when 'FOULS_FT' then statistics.fouls_away when 'YELLOW_CARDS_FT' then statistics.yellow_cards_away when 'POSSESSION_FT' then statistics.possession_away end as target_away
    from compare_v2.research_phase4_raw_fixtures fixture
    join compare_v2.research_phase4_raw_leagues league on league.import_id = fixture.import_id and league.league_id = fixture.league_id
    left join compare_v2.research_phase4_raw_statistics statistics on statistics.import_id = fixture.import_id and statistics.fixture_id = fixture.fixture_id
    where fixture.import_id = p_import_id and fixture.kickoff < p_max_fixture_kickoff
  ), eligibility as (
    select *, case
      when not has_statistics then 'missing_match_statistics'
      when p_metric_key = 'FOULS_FT' and (fouls_home is null or fouls_away is null) then 'missing_fouls'
      when p_metric_key = 'FOULS_FT' and (fouls_home < 0 or fouls_away < 0) then 'negative_fouls'
      when p_metric_key = 'FOULS_FT' and fouls_home = 0 and fouls_away = 0 then 'suspicious_fouls_zero_pair'
      when p_metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home is null or yellow_cards_away is null) then 'missing_yellow_cards'
      when p_metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home < 0 or yellow_cards_away < 0) then 'negative_yellow_cards'
      when p_metric_key = 'POSSESSION_FT' and (possession_home is null or possession_away is null) then 'missing_possession'
      when p_metric_key = 'POSSESSION_FT' and (possession_home < 0 or possession_away < 0 or possession_home > 100 or possession_away > 100) then 'possession_out_of_range'
      when p_metric_key = 'POSSESSION_FT' and possession_home + possession_away not between 99 and 101 then 'possession_sum_outside_rounding'
      else null end as exclusion_reason
    from classified
  ), payload as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'fixture_id', fixture_id, 'raw_fixture_hash', raw_fixture_hash,
      'raw_statistic_hash', raw_statistic_hash, 'raw_league_hash', raw_league_hash,
      'eligible', exclusion_reason is null, 'exclusion_reason', exclusion_reason
    ) order by fixture_id), '[]'::jsonb) value from eligibility
  )
  select compare_v2.canonical_jsonb_sha256(value) into v_dataset_hash from payload;

  with classified as (
    select fixture.fixture_id, statistics.fixture_id is not null as has_statistics,
      statistics.fouls_home, statistics.fouls_away, statistics.yellow_cards_home, statistics.yellow_cards_away, statistics.possession_home, statistics.possession_away
    from compare_v2.research_phase4_raw_fixtures fixture
    left join compare_v2.research_phase4_raw_statistics statistics on statistics.import_id = fixture.import_id and statistics.fixture_id = fixture.fixture_id
    where fixture.import_id = p_import_id and fixture.kickoff < p_max_fixture_kickoff
  ), eligibility as (
    select *, case
      when not has_statistics then 'missing_match_statistics'
      when p_metric_key = 'FOULS_FT' and (fouls_home is null or fouls_away is null) then 'missing_fouls'
      when p_metric_key = 'FOULS_FT' and (fouls_home < 0 or fouls_away < 0) then 'negative_fouls'
      when p_metric_key = 'FOULS_FT' and fouls_home = 0 and fouls_away = 0 then 'suspicious_fouls_zero_pair'
      when p_metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home is null or yellow_cards_away is null) then 'missing_yellow_cards'
      when p_metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home < 0 or yellow_cards_away < 0) then 'negative_yellow_cards'
      when p_metric_key = 'POSSESSION_FT' and (possession_home is null or possession_away is null) then 'missing_possession'
      when p_metric_key = 'POSSESSION_FT' and (possession_home < 0 or possession_away < 0 or possession_home > 100 or possession_away > 100) then 'possession_out_of_range'
      when p_metric_key = 'POSSESSION_FT' and possession_home + possession_away not between 99 and 101 then 'possession_sum_outside_rounding'
      else null end as exclusion_reason
    from classified
  )
  select jsonb_build_object(
    'metric_key', p_metric_key, 'ft_fixture_rows', count(*),
    'eligible_rows', count(*) filter(where exclusion_reason is null),
    'ineligible_rows', count(*) filter(where exclusion_reason is not null),
    'exclusions', coalesce(jsonb_object_agg(exclusion_reason, row_count) filter(where exclusion_reason is not null), '{}'::jsonb)
  ) into v_coverage
  from (select exclusion_reason, count(*) row_count from eligibility group by exclusion_reason) grouped;

  insert into compare_v2.research_phase4_dataset_runs(run_id, import_id, metric_key, max_fixture_kickoff, dataset_hash, coverage)
  values (v_run_id, p_import_id, p_metric_key, p_max_fixture_kickoff, v_dataset_hash, v_coverage);

  insert into compare_v2.research_phase4_dataset_rows(
    run_id, fixture_id, kickoff, league_id, league_name, season_id, home_team_id, away_team_id,
    target_home, target_away, eligible, exclusion_reason, raw_fixture_hash, raw_statistic_hash, raw_league_hash
  )
  with classified as (
    select fixture.fixture_id, fixture.kickoff, fixture.league_id, league.league_name, fixture.season_id, fixture.home_team_id, fixture.away_team_id,
      fixture.raw_fixture_hash, league.raw_league_hash,
      coalesce(statistics.raw_statistic_hash, compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id', fixture.fixture_id, 'missing_phase4_statistics', true))) as raw_statistic_hash,
      statistics.fixture_id is not null as has_statistics,
      statistics.fouls_home, statistics.fouls_away, statistics.yellow_cards_home, statistics.yellow_cards_away, statistics.possession_home, statistics.possession_away,
      case p_metric_key when 'FOULS_FT' then statistics.fouls_home when 'YELLOW_CARDS_FT' then statistics.yellow_cards_home when 'POSSESSION_FT' then statistics.possession_home end target_home,
      case p_metric_key when 'FOULS_FT' then statistics.fouls_away when 'YELLOW_CARDS_FT' then statistics.yellow_cards_away when 'POSSESSION_FT' then statistics.possession_away end target_away
    from compare_v2.research_phase4_raw_fixtures fixture
    join compare_v2.research_phase4_raw_leagues league on league.import_id=fixture.import_id and league.league_id=fixture.league_id
    left join compare_v2.research_phase4_raw_statistics statistics on statistics.import_id=fixture.import_id and statistics.fixture_id=fixture.fixture_id
    where fixture.import_id=p_import_id and fixture.kickoff<p_max_fixture_kickoff
  )
  select v_run_id, fixture_id, kickoff, league_id, league_name, season_id, home_team_id, away_team_id,
    target_home, target_away, exclusion_reason is null, exclusion_reason, raw_fixture_hash, raw_statistic_hash, raw_league_hash
  from (
    select *, case
      when not has_statistics then 'missing_match_statistics'
      when p_metric_key = 'FOULS_FT' and (fouls_home is null or fouls_away is null) then 'missing_fouls'
      when p_metric_key = 'FOULS_FT' and (fouls_home < 0 or fouls_away < 0) then 'negative_fouls'
      when p_metric_key = 'FOULS_FT' and fouls_home = 0 and fouls_away = 0 then 'suspicious_fouls_zero_pair'
      when p_metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home is null or yellow_cards_away is null) then 'missing_yellow_cards'
      when p_metric_key = 'YELLOW_CARDS_FT' and (yellow_cards_home < 0 or yellow_cards_away < 0) then 'negative_yellow_cards'
      when p_metric_key = 'POSSESSION_FT' and (possession_home is null or possession_away is null) then 'missing_possession'
      when p_metric_key = 'POSSESSION_FT' and (possession_home < 0 or possession_away < 0 or possession_home > 100 or possession_away > 100) then 'possession_out_of_range'
      when p_metric_key = 'POSSESSION_FT' and possession_home + possession_away not between 99 and 101 then 'possession_sum_outside_rounding'
      else null end exclusion_reason
    from classified
  ) eligibility;
  return v_run_id;
end;
$$;

create or replace function compare_v2.phase4_sports_time_feature_provenance(p_run_id uuid, p_fixture_id integer)
returns table(fixture_id integer, metric_key text, kickoff timestamptz, historical_row_count integer, historical_fixture_set jsonb, historical_fixture_set_hash text, source_revision_set_hash text)
language plpgsql stable security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_target compare_v2.research_phase4_dataset_rows%rowtype; v_metric text; v_source_hash text;
begin
  select row.* into v_target from compare_v2.research_phase4_dataset_rows row where row.run_id=p_run_id and row.fixture_id=p_fixture_id;
  if not found then raise exception using errcode='22023',message='compare_v2.phase4_sports_time_feature_provenance: target fixture is absent from run'; end if;
  select run.metric_key, imported.source_revision_set_hash into v_metric, v_source_hash
  from compare_v2.research_phase4_dataset_runs run join compare_v2.research_phase4_imports imported on imported.import_id=run.import_id where run.run_id=p_run_id;
  return query
  with historical as (
    select row.fixture_id historical_fixture_id, row.raw_fixture_hash, row.raw_statistic_hash, row.raw_league_hash
    from compare_v2.research_phase4_dataset_rows row
    where row.run_id=p_run_id and row.eligible and row.fixture_id<>p_fixture_id and row.kickoff<v_target.kickoff
  ), payload as (
    select coalesce(jsonb_agg(jsonb_build_object('fixture_id',historical_fixture_id,'raw_fixture_hash',raw_fixture_hash,'raw_statistic_hash',raw_statistic_hash,'raw_league_hash',raw_league_hash) order by historical_fixture_id),'[]'::jsonb) value from historical
  )
  select p_fixture_id,v_metric,v_target.kickoff,(select count(*)::integer from historical),value,compare_v2.canonical_jsonb_sha256(value),v_source_hash from payload;
end;
$$;

with definitions as (
  select * from (values
    ('fouls_ft_point_in_time','FOULS_FT','Pre-kickoff league/team attack, defence and recent-form estimates built from eligible FOULS_FT rows only. The target and all same-kickoff rows are excluded.','Null/negative values and suspicious 0-0 pairs are ineligible only for FOULS_FT.'),
    ('yellow_cards_ft_point_in_time','YELLOW_CARDS_FT','Pre-kickoff league/team estimates built from eligible YELLOW_CARDS_FT rows only. The target and all same-kickoff rows are excluded.','Null/negative values are ineligible only for YELLOW_CARDS_FT; observed 0-0 card pairs remain valid.'),
    ('possession_ft_share_point_in_time','POSSESSION_FT','Pre-kickoff home possession share estimates built from eligible complementary 0-100 possession pairs only. The target and all same-kickoff rows are excluded.','Null, out-of-range or non-complementary pairs are ineligible only for POSSESSION_FT.')
  ) as item(feature_key,target_key,mathematical_definition,null_policy)
)
insert into compare_v2.feature_registry(feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy,feature_hash,code_commit)
select feature_key,'1.0.0',mathematical_definition,array['compare_v2.research_phase4_raw_fixtures','compare_v2.research_phase4_raw_statistics','compare_v2.research_phase4_raw_leagues']::text[],
  'Sports-time research only: strictly earlier kickoff; same-kickoff batches cannot observe one another; never availability-certified.',null_policy,
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0','mathematical_definition',mathematical_definition,'raw_source_contract',to_jsonb(array['compare_v2.research_phase4_raw_fixtures','compare_v2.research_phase4_raw_statistics','compare_v2.research_phase4_raw_leagues']::text[]),'availability_policy','Sports-time research only: strictly earlier kickoff; same-kickoff batches cannot observe one another; never availability-certified.','null_policy',null_policy,'code_commit',null::text)),null
from definitions on conflict(feature_key,semantic_version) do nothing;

with formulas as (
  select * from (values
    ('fouls_ft_candidate_set','FOULS_FT','fouls_ft_point_in_time'),
    ('yellow_cards_ft_candidate_set','YELLOW_CARDS_FT','yellow_cards_ft_point_in_time'),
    ('possession_ft_candidate_set','POSSESSION_FT','possession_ft_share_point_in_time')
  ) as item(formula_key,target_key,feature_key)
), prepared as (
  select formula_key,target_key,feature_key,compare_v2.canonical_jsonb_sha256(jsonb_build_object('selection','walk_forward_paired_calibration_ablation_stability')) config_hash from formulas
)
insert into compare_v2.formula_registry(formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config_hash,formula_hash,artifact_hash,code_commit)
select formula_key,'1.0.0',target_key,'candidate_set',jsonb_build_array(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0')),
  'Research-only walk-forward candidate set; no shadow, inference or production permission.',config_hash,
  compare_v2.canonical_jsonb_sha256(jsonb_build_object('formula_key',formula_key,'semantic_version','1.0.0','target_key',target_key,'model_family','candidate_set','input_feature_versions',jsonb_build_array(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0')),'temporal_policy','Research-only walk-forward candidate set; no shadow, inference or production permission.','config_hash',config_hash,'artifact_hash',null::text,'code_commit',null::text)),null,null
from prepared on conflict(formula_key,semantic_version) do nothing;

insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'feature',feature_key,semantic_version,'submitted',feature_hash,'Phase 4 research-only definition'
from compare_v2.feature_registry registry
where feature_key in ('fouls_ft_point_in_time','yellow_cards_ft_point_in_time','possession_ft_share_point_in_time')
  and not exists (select 1 from compare_v2.definition_lifecycle_events event where event.definition_kind='feature' and event.definition_key=registry.feature_key and event.semantic_version=registry.semantic_version and event.event_type='submitted');
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'formula',formula_key,semantic_version,'submitted',formula_hash,'Phase 4 research-only candidate set'
from compare_v2.formula_registry registry
where formula_key in ('fouls_ft_candidate_set','yellow_cards_ft_candidate_set','possession_ft_candidate_set')
  and not exists (select 1 from compare_v2.definition_lifecycle_events event where event.definition_kind='formula' and event.definition_key=registry.formula_key and event.semantic_version=registry.semantic_version and event.event_type='submitted');

create trigger trg_research_phase4_imports_immutable_update before update on compare_v2.research_phase4_imports for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_imports_immutable_delete before delete on compare_v2.research_phase4_imports for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_raw_leagues_immutable_update before update on compare_v2.research_phase4_raw_leagues for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_raw_leagues_immutable_delete before delete on compare_v2.research_phase4_raw_leagues for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_raw_fixtures_immutable_update before update on compare_v2.research_phase4_raw_fixtures for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_raw_fixtures_immutable_delete before delete on compare_v2.research_phase4_raw_fixtures for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_raw_statistics_immutable_update before update on compare_v2.research_phase4_raw_statistics for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_raw_statistics_immutable_delete before delete on compare_v2.research_phase4_raw_statistics for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_dataset_runs_immutable_update before update on compare_v2.research_phase4_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_dataset_runs_immutable_delete before delete on compare_v2.research_phase4_dataset_runs for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_dataset_rows_immutable_update before update on compare_v2.research_phase4_dataset_rows for each row execute function compare_v2.reject_mutation();
create trigger trg_research_phase4_dataset_rows_immutable_delete before delete on compare_v2.research_phase4_dataset_rows for each row execute function compare_v2.reject_mutation();

revoke all on compare_v2.research_phase4_imports,compare_v2.research_phase4_raw_leagues,compare_v2.research_phase4_raw_fixtures,compare_v2.research_phase4_raw_statistics,compare_v2.research_phase4_dataset_runs,compare_v2.research_phase4_dataset_rows from public,anon,authenticated;
revoke execute on function compare_v2.assert_phase4_import_complete(uuid),compare_v2.phase4_canonical_league_mapping_mismatches(uuid),compare_v2.materialize_phase4_sports_time_dataset(uuid,text,timestamptz),compare_v2.phase4_sports_time_feature_provenance(uuid,integer) from public,anon,authenticated;
grant all on compare_v2.research_phase4_imports,compare_v2.research_phase4_raw_leagues,compare_v2.research_phase4_raw_fixtures,compare_v2.research_phase4_raw_statistics,compare_v2.research_phase4_dataset_runs,compare_v2.research_phase4_dataset_rows to service_role;
grant execute on function compare_v2.assert_phase4_import_complete(uuid),compare_v2.phase4_canonical_league_mapping_mismatches(uuid),compare_v2.materialize_phase4_sports_time_dataset(uuid,text,timestamptz),compare_v2.phase4_sports_time_feature_provenance(uuid,integer) to service_role;
alter table compare_v2.research_phase4_imports enable row level security;
alter table compare_v2.research_phase4_raw_leagues enable row level security;
alter table compare_v2.research_phase4_raw_fixtures enable row level security;
alter table compare_v2.research_phase4_raw_statistics enable row level security;
alter table compare_v2.research_phase4_dataset_runs enable row level security;
alter table compare_v2.research_phase4_dataset_rows enable row level security;

comment on table compare_v2.research_phase4_imports is 'Immutable, local-only sports-time import manifest for FOULS_FT, YELLOW_CARDS_FT and POSSESSION_FT. Never availability-certified, shadow, inference or production.';
commit;
