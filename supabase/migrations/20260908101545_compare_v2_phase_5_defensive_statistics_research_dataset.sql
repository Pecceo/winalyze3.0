begin;

-- Phase 5 is local, immutable and sports-time research only.  It deliberately
-- has no availability-certified, shadow, inference or production contract.
create table compare_v2.research_phase5_imports (
  import_id uuid primary key default gen_random_uuid(),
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

create table compare_v2.research_phase5_raw_leagues (
  import_id uuid not null references compare_v2.research_phase5_imports(import_id) on delete restrict,
  league_id integer not null, league_name text not null check (length(btrim(league_name)) > 0), country integer,
  raw_league_hash text not null check (raw_league_hash ~ '^[0-9a-f]{64}$'), primary key(import_id,league_id)
);
create table compare_v2.research_phase5_raw_fixtures (
  import_id uuid not null references compare_v2.research_phase5_imports(import_id) on delete restrict,
  fixture_id integer not null, kickoff timestamptz not null, league_id integer not null, season_id integer,
  home_team_id integer, away_team_id integer, status text not null check(status='FT'),
  raw_fixture_hash text not null check(raw_fixture_hash ~ '^[0-9a-f]{64}$'),
  primary key(import_id,fixture_id),
  foreign key(import_id,league_id) references compare_v2.research_phase5_raw_leagues(import_id,league_id) on delete restrict
);
create index research_phase5_raw_fixtures_temporal_idx on compare_v2.research_phase5_raw_fixtures(import_id,kickoff,fixture_id);
create table compare_v2.research_phase5_raw_statistics (
  import_id uuid not null, fixture_id integer not null,
  saves_home integer, saves_away integer, tackles_home integer, tackles_away integer,
  offsides_home integer, offsides_away integer, red_cards_home integer, red_cards_away integer,
  shots_on_target_home integer, shots_on_target_away integer, last_updated timestamptz,
  raw_statistic_hash text not null check(raw_statistic_hash ~ '^[0-9a-f]{64}$'),
  primary key(import_id,fixture_id),
  foreign key(import_id,fixture_id) references compare_v2.research_phase5_raw_fixtures(import_id,fixture_id) on delete restrict
);

-- Only these three time blocks are excluded for TACKLES.  They are evidence-led
-- source-default periods, not a rule that treats all 0-0 outcomes as invalid.
create table compare_v2.research_phase5_tackles_exclusion_periods (
  period_key text primary key, league_id integer not null, country integer not null,
  starts_at timestamptz not null, ends_at timestamptz not null check(ends_at > starts_at),
  reason text not null, evidence text not null,
  classification text not null default 'research_only' check(classification='research_only')
);
insert into compare_v2.research_phase5_tackles_exclusion_periods(period_key,league_id,country,starts_at,ends_at,reason,evidence) values
 ('league_609_2023_jul_aug',609,86,'2023-07-01T00:00:00Z','2023-09-01T00:00:00Z','probable_default_or_missing_tackles','36 of 36 FT fixtures were tackles 0-0 while other match statistics were frequently populated'),
 ('league_609_2024_aug_nov',609,86,'2024-08-01T00:00:00Z','2024-12-01T00:00:00Z','probable_default_or_missing_tackles','96 of 113 FT fixtures were tackles 0-0 while other match statistics were frequently populated'),
 ('league_609_2026_jul_sep',609,86,'2026-07-01T00:00:00Z','2026-10-01T00:00:00Z','probable_default_or_missing_tackles','32 of 38 FT fixtures were tackles 0-0 while other match statistics were frequently populated');

create table compare_v2.research_phase5_dataset_runs (
  run_id uuid primary key default gen_random_uuid(), import_id uuid not null references compare_v2.research_phase5_imports(import_id) on delete restrict,
  metric_key text not null check(metric_key in ('SAVES_FT','TACKLES_FT','OFFSIDES_FT','RED_CARDS_FT')),
  max_fixture_kickoff timestamptz not null, dataset_hash text not null check(dataset_hash ~ '^[0-9a-f]{64}$'),
  coverage jsonb not null check(jsonb_typeof(coverage)='object'), classification text not null default 'research_only' check(classification='research_only'),
  created_at timestamptz not null default clock_timestamp(), unique(import_id,metric_key,max_fixture_kickoff)
);
create table compare_v2.research_phase5_dataset_rows (
  run_id uuid not null references compare_v2.research_phase5_dataset_runs(run_id) on delete restrict,
  fixture_id integer not null, kickoff timestamptz not null, league_id integer not null, league_name text not null, season_id integer,
  home_team_id integer, away_team_id integer, target_home integer, target_away integer,
  eligible boolean not null, exclusion_reason text,
  raw_fixture_hash text not null check(raw_fixture_hash ~ '^[0-9a-f]{64}$'), raw_statistic_hash text not null check(raw_statistic_hash ~ '^[0-9a-f]{64}$'), raw_league_hash text not null check(raw_league_hash ~ '^[0-9a-f]{64}$'),
  primary key(run_id,fixture_id), check((eligible and exclusion_reason is null) or (not eligible and exclusion_reason is not null))
);
create index research_phase5_dataset_rows_temporal_idx on compare_v2.research_phase5_dataset_rows(run_id,kickoff,fixture_id);

create or replace function compare_v2.phase5_raw_fixture_hash(p_fixture_id integer,p_kickoff timestamptz,p_league_id integer,p_season_id integer,p_home_team_id integer,p_away_team_id integer,p_status text)
returns text language sql immutable set search_path=pg_catalog,pg_temp as $$
 select compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',p_fixture_id,'kickoff',p_kickoff,'league_id',p_league_id,'season_id',p_season_id,'home_team_id',p_home_team_id,'away_team_id',p_away_team_id,'status',p_status));
$$;
create or replace function compare_v2.phase5_raw_statistic_hash(p_fixture_id integer,p_saves_home integer,p_saves_away integer,p_tackles_home integer,p_tackles_away integer,p_offsides_home integer,p_offsides_away integer,p_red_home integer,p_red_away integer,p_sot_home integer,p_sot_away integer,p_last_updated timestamptz)
returns text language sql immutable set search_path=pg_catalog,pg_temp as $$
 select compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',p_fixture_id,'saves_home',p_saves_home,'saves_away',p_saves_away,'tackles_home',p_tackles_home,'tackles_away',p_tackles_away,'offsides_home',p_offsides_home,'offsides_away',p_offsides_away,'red_cards_home',p_red_home,'red_cards_away',p_red_away,'shots_on_target_home',p_sot_home,'shots_on_target_away',p_sot_away,'last_updated',p_last_updated));
$$;
create or replace function compare_v2.phase5_raw_league_hash(p_league_id integer,p_name text,p_country integer)
returns text language sql immutable set search_path=pg_catalog,pg_temp as $$ select compare_v2.canonical_jsonb_sha256(jsonb_build_object('league_id',p_league_id,'league_name',p_name,'country',p_country)); $$;

create or replace function compare_v2.assert_phase5_import_complete(p_import_id uuid) returns void language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare manifest compare_v2.research_phase5_imports%rowtype;
begin
 select * into manifest from compare_v2.research_phase5_imports where import_id=p_import_id;
 if not found then raise exception using errcode='22023',message='unknown Phase 5 import'; end if;
 if (select count(*) from compare_v2.research_phase5_raw_fixtures where import_id=p_import_id)<>manifest.exported_ft_fixture_count
 or (select count(*) from compare_v2.research_phase5_raw_statistics where import_id=p_import_id)<>manifest.exported_statistics_row_count
 or (select count(*) from compare_v2.research_phase5_raw_leagues where import_id=p_import_id)<>manifest.exported_league_count then raise exception using errcode='22023',message='Phase 5 import manifest count mismatch'; end if;
end; $$;
create or replace function compare_v2.phase5_canonical_league_mapping_mismatches(p_import_id uuid)
returns table(league_id integer,imported_name text,imported_country integer,local_name text,local_country integer)
language sql stable security invoker set search_path=compare_v2,public,pg_temp as $$
 select r.league_id,r.league_name,r.country,l.name,l.country from compare_v2.research_phase5_raw_leagues r left join public.leagues l on l.id=r.league_id where r.import_id=p_import_id and (l.id is null or l.name is distinct from r.league_name or l.country is distinct from r.country);
$$;

create or replace function compare_v2.materialize_phase5_sports_time_dataset(p_import_id uuid,p_metric_key text,p_max_fixture_kickoff timestamptz)
returns uuid language plpgsql security invoker set search_path=compare_v2,pg_temp as $$
declare run uuid:=gen_random_uuid(); dataset text; coverage_value jsonb;
begin
 if p_metric_key not in ('SAVES_FT','TACKLES_FT','OFFSIDES_FT','RED_CARDS_FT') or p_max_fixture_kickoff is null then raise exception using errcode='22023',message='valid Phase 5 metric and cutoff required'; end if;
 perform compare_v2.assert_phase5_import_complete(p_import_id);
 if exists(select 1 from compare_v2.phase5_canonical_league_mapping_mismatches(p_import_id)) then raise exception using errcode='22023',message='canonical league mapping mismatch'; end if;
 with classified as (
   select f.fixture_id,f.kickoff,f.league_id,l.league_name,f.season_id,f.home_team_id,f.away_team_id,f.raw_fixture_hash,l.raw_league_hash,
    coalesce(s.raw_statistic_hash,compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',f.fixture_id,'missing_phase5_statistics',true))) raw_statistic_hash,
    s.fixture_id is not null has_statistics,
    case p_metric_key when 'SAVES_FT' then s.saves_home when 'TACKLES_FT' then s.tackles_home when 'OFFSIDES_FT' then s.offsides_home when 'RED_CARDS_FT' then s.red_cards_home end target_home,
    case p_metric_key when 'SAVES_FT' then s.saves_away when 'TACKLES_FT' then s.tackles_away when 'OFFSIDES_FT' then s.offsides_away when 'RED_CARDS_FT' then s.red_cards_away end target_away,
    exists(select 1 from compare_v2.research_phase5_tackles_exclusion_periods e where e.league_id=f.league_id and f.kickoff>=e.starts_at and f.kickoff<e.ends_at) in_corrupt_tackle_period
   from compare_v2.research_phase5_raw_fixtures f join compare_v2.research_phase5_raw_leagues l on l.import_id=f.import_id and l.league_id=f.league_id left join compare_v2.research_phase5_raw_statistics s on s.import_id=f.import_id and s.fixture_id=f.fixture_id
   where f.import_id=p_import_id and f.kickoff<p_max_fixture_kickoff
 ), eligibility as (
  select *,case when not has_statistics then 'missing_match_statistics' when target_home is null or target_away is null then 'missing_target' when target_home<0 or target_away<0 then 'negative_target' when p_metric_key='TACKLES_FT' and in_corrupt_tackle_period and target_home=0 and target_away=0 then 'documented_tackles_default_period' else null end exclusion_reason from classified
 ), payload as (select coalesce(jsonb_agg(jsonb_build_object('fixture_id',fixture_id,'raw_fixture_hash',raw_fixture_hash,'raw_statistic_hash',raw_statistic_hash,'raw_league_hash',raw_league_hash,'eligible',exclusion_reason is null,'exclusion_reason',exclusion_reason) order by fixture_id),'[]'::jsonb) value from eligibility)
 select compare_v2.canonical_jsonb_sha256(value) into dataset from payload;
 with classified as (
   select f.fixture_id,s.fixture_id is not null has_statistics,
    case p_metric_key when 'SAVES_FT' then s.saves_home when 'TACKLES_FT' then s.tackles_home when 'OFFSIDES_FT' then s.offsides_home when 'RED_CARDS_FT' then s.red_cards_home end target_home,
    case p_metric_key when 'SAVES_FT' then s.saves_away when 'TACKLES_FT' then s.tackles_away when 'OFFSIDES_FT' then s.offsides_away when 'RED_CARDS_FT' then s.red_cards_away end target_away,
    exists(select 1 from compare_v2.research_phase5_tackles_exclusion_periods e where e.league_id=f.league_id and f.kickoff>=e.starts_at and f.kickoff<e.ends_at) in_corrupt_tackle_period
   from compare_v2.research_phase5_raw_fixtures f left join compare_v2.research_phase5_raw_statistics s on s.import_id=f.import_id and s.fixture_id=f.fixture_id where f.import_id=p_import_id and f.kickoff<p_max_fixture_kickoff
 ), eligibility as (select *,case when not has_statistics then 'missing_match_statistics' when target_home is null or target_away is null then 'missing_target' when target_home<0 or target_away<0 then 'negative_target' when p_metric_key='TACKLES_FT' and in_corrupt_tackle_period and target_home=0 and target_away=0 then 'documented_tackles_default_period' else null end exclusion_reason from classified), grouped as (select exclusion_reason,count(*) count from eligibility group by exclusion_reason)
 select jsonb_build_object('metric_key',p_metric_key,'ft_fixture_rows',(select count(*) from eligibility),'eligible_rows',(select count(*) from eligibility where exclusion_reason is null),'ineligible_rows',(select count(*) from eligibility where exclusion_reason is not null),'exclusions',coalesce((select jsonb_object_agg(exclusion_reason,count) from grouped where exclusion_reason is not null),'{}'::jsonb)) into coverage_value;
 insert into compare_v2.research_phase5_dataset_runs(run_id,import_id,metric_key,max_fixture_kickoff,dataset_hash,coverage) values(run,p_import_id,p_metric_key,p_max_fixture_kickoff,dataset,coverage_value);
 insert into compare_v2.research_phase5_dataset_rows(run_id,fixture_id,kickoff,league_id,league_name,season_id,home_team_id,away_team_id,target_home,target_away,eligible,exclusion_reason,raw_fixture_hash,raw_statistic_hash,raw_league_hash)
 with classified as (
   select f.fixture_id,f.kickoff,f.league_id,l.league_name,f.season_id,f.home_team_id,f.away_team_id,f.raw_fixture_hash,l.raw_league_hash,coalesce(s.raw_statistic_hash,compare_v2.canonical_jsonb_sha256(jsonb_build_object('fixture_id',f.fixture_id,'missing_phase5_statistics',true))) raw_statistic_hash,s.fixture_id is not null has_statistics,
    case p_metric_key when 'SAVES_FT' then s.saves_home when 'TACKLES_FT' then s.tackles_home when 'OFFSIDES_FT' then s.offsides_home when 'RED_CARDS_FT' then s.red_cards_home end target_home,
    case p_metric_key when 'SAVES_FT' then s.saves_away when 'TACKLES_FT' then s.tackles_away when 'OFFSIDES_FT' then s.offsides_away when 'RED_CARDS_FT' then s.red_cards_away end target_away,
    exists(select 1 from compare_v2.research_phase5_tackles_exclusion_periods e where e.league_id=f.league_id and f.kickoff>=e.starts_at and f.kickoff<e.ends_at) in_corrupt_tackle_period
   from compare_v2.research_phase5_raw_fixtures f join compare_v2.research_phase5_raw_leagues l on l.import_id=f.import_id and l.league_id=f.league_id left join compare_v2.research_phase5_raw_statistics s on s.import_id=f.import_id and s.fixture_id=f.fixture_id where f.import_id=p_import_id and f.kickoff<p_max_fixture_kickoff
 ), eligibility as (select *,case when not has_statistics then 'missing_match_statistics' when target_home is null or target_away is null then 'missing_target' when target_home<0 or target_away<0 then 'negative_target' when p_metric_key='TACKLES_FT' and in_corrupt_tackle_period and target_home=0 and target_away=0 then 'documented_tackles_default_period' else null end exclusion_reason from classified)
 select run,fixture_id,kickoff,league_id,league_name,season_id,home_team_id,away_team_id,target_home,target_away,exclusion_reason is null,exclusion_reason,raw_fixture_hash,raw_statistic_hash,raw_league_hash from eligibility;
 return run;
end; $$;

create or replace function compare_v2.phase5_sports_time_feature_provenance(p_run_id uuid,p_fixture_id integer)
returns table(fixture_id integer,metric_key text,kickoff timestamptz,historical_row_count integer,historical_fixture_set_hash text,source_revision_set_hash text) language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare target compare_v2.research_phase5_dataset_rows%rowtype; metric text; source_hash text;
begin
 select d.* into target from compare_v2.research_phase5_dataset_rows d where d.run_id=p_run_id and d.fixture_id=p_fixture_id; if not found then raise exception using errcode='22023',message='target fixture absent from Phase 5 run'; end if;
 select r.metric_key,i.source_revision_set_hash into metric,source_hash from compare_v2.research_phase5_dataset_runs r join compare_v2.research_phase5_imports i using(import_id) where r.run_id=p_run_id;
 return query with historical as (select d.fixture_id,d.raw_fixture_hash,d.raw_statistic_hash,d.raw_league_hash from compare_v2.research_phase5_dataset_rows d where d.run_id=p_run_id and d.eligible and d.fixture_id<>p_fixture_id and d.kickoff<target.kickoff), payload as (select coalesce(jsonb_agg(jsonb_build_object('fixture_id',h.fixture_id,'raw_fixture_hash',h.raw_fixture_hash,'raw_statistic_hash',h.raw_statistic_hash,'raw_league_hash',h.raw_league_hash) order by h.fixture_id),'[]'::jsonb) value from historical h) select p_fixture_id,metric,target.kickoff,(select count(*)::integer from historical),compare_v2.canonical_jsonb_sha256(value),source_hash from payload;
end; $$;

with definitions as (select * from(values
 ('saves_ft_point_in_time','SAVES_FT','Pre-kickoff league/team estimates from eligible direct SAVES rows; SOT mismatch never removes a direct target.','Null/negative saves excluded; saves/SOT mismatch retained for direct model and tracked for structural sensitivity.'),
 ('tackles_ft_point_in_time','TACKLES_FT','Pre-kickoff league/team estimates excluding only documented default-source 0-0 blocks.','Null/negative values and documented corruption blocks excluded; other observed 0-0 pairs retained.'),
 ('offsides_ft_point_in_time','OFFSIDES_FT','Pre-kickoff league/team estimates from nonnegative observed offsides.','Null/negative excluded; zero is a valid observation.'),
 ('red_cards_ft_point_in_time','RED_CARDS_FT','Pre-kickoff rare-event league/team estimates from nonnegative observed red cards.','Null/negative excluded; zero is a valid observation.')
) v(feature_key,target_key,mathematical_definition,null_policy))
insert into compare_v2.feature_registry(feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy,feature_hash,code_commit)
select feature_key,'1.0.0',mathematical_definition,array['compare_v2.research_phase5_raw_fixtures','compare_v2.research_phase5_raw_statistics','compare_v2.research_phase5_raw_leagues']::text[],'Sports-time research only: strictly earlier kickoff; same-kickoff batches excluded; never availability-certified.',null_policy,compare_v2.canonical_jsonb_sha256(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0','mathematical_definition',mathematical_definition,'raw_source_contract',to_jsonb(array['compare_v2.research_phase5_raw_fixtures','compare_v2.research_phase5_raw_statistics','compare_v2.research_phase5_raw_leagues']::text[]),'availability_policy','Sports-time research only: strictly earlier kickoff; same-kickoff batches excluded; never availability-certified.','null_policy',null_policy,'code_commit',null::text)),null from definitions on conflict(feature_key,semantic_version) do nothing;
with formulas as (select * from(values ('saves_ft_candidate_set','SAVES_FT','saves_ft_point_in_time'),('tackles_ft_candidate_set','TACKLES_FT','tackles_ft_point_in_time'),('offsides_ft_candidate_set','OFFSIDES_FT','offsides_ft_point_in_time'),('red_cards_ft_candidate_set','RED_CARDS_FT','red_cards_ft_point_in_time')) v(formula_key,target_key,feature_key)), prepared as (select *,compare_v2.canonical_jsonb_sha256(jsonb_build_object('selection','walk_forward_paired_calibration_ablation_stability')) config_hash from formulas)
insert into compare_v2.formula_registry(formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config_hash,formula_hash,artifact_hash,code_commit)
select formula_key,'1.0.0',target_key,'candidate_set',jsonb_build_array(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0')),'Research-only walk-forward candidate set; no shadow, inference or production permission.',config_hash,compare_v2.canonical_jsonb_sha256(jsonb_build_object('formula_key',formula_key,'semantic_version','1.0.0','target_key',target_key,'model_family','candidate_set','input_feature_versions',jsonb_build_array(jsonb_build_object('feature_key',feature_key,'semantic_version','1.0.0')),'temporal_policy','Research-only walk-forward candidate set; no shadow, inference or production permission.','config_hash',config_hash,'artifact_hash',null::text,'code_commit',null::text)),null,null from prepared on conflict(formula_key,semantic_version) do nothing;
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'feature',feature_key,semantic_version,'submitted',feature_hash,'Phase 5 research-only definition' from compare_v2.feature_registry r where feature_key in ('saves_ft_point_in_time','tackles_ft_point_in_time','offsides_ft_point_in_time','red_cards_ft_point_in_time') and not exists(select 1 from compare_v2.definition_lifecycle_events e where e.definition_kind='feature' and e.definition_key=r.feature_key and e.semantic_version=r.semantic_version and e.event_type='submitted');
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason)
select 'formula',formula_key,semantic_version,'submitted',formula_hash,'Phase 5 research-only candidate set' from compare_v2.formula_registry r where formula_key in ('saves_ft_candidate_set','tackles_ft_candidate_set','offsides_ft_candidate_set','red_cards_ft_candidate_set') and not exists(select 1 from compare_v2.definition_lifecycle_events e where e.definition_kind='formula' and e.definition_key=r.formula_key and e.semantic_version=r.semantic_version and e.event_type='submitted');

do $$ declare tab text; begin foreach tab in array array['research_phase5_imports','research_phase5_raw_leagues','research_phase5_raw_fixtures','research_phase5_raw_statistics','research_phase5_tackles_exclusion_periods','research_phase5_dataset_runs','research_phase5_dataset_rows'] loop execute format('create trigger trg_%s_immutable_update before update on compare_v2.%I for each row execute function compare_v2.reject_mutation()',tab,tab); execute format('create trigger trg_%s_immutable_delete before delete on compare_v2.%I for each row execute function compare_v2.reject_mutation()',tab,tab); execute format('alter table compare_v2.%I enable row level security',tab); end loop; end $$;
revoke all on compare_v2.research_phase5_imports,compare_v2.research_phase5_raw_leagues,compare_v2.research_phase5_raw_fixtures,compare_v2.research_phase5_raw_statistics,compare_v2.research_phase5_tackles_exclusion_periods,compare_v2.research_phase5_dataset_runs,compare_v2.research_phase5_dataset_rows from public,anon,authenticated;
revoke execute on function compare_v2.assert_phase5_import_complete(uuid),compare_v2.phase5_canonical_league_mapping_mismatches(uuid),compare_v2.materialize_phase5_sports_time_dataset(uuid,text,timestamptz),compare_v2.phase5_sports_time_feature_provenance(uuid,integer) from public,anon,authenticated;
grant all on compare_v2.research_phase5_imports,compare_v2.research_phase5_raw_leagues,compare_v2.research_phase5_raw_fixtures,compare_v2.research_phase5_raw_statistics,compare_v2.research_phase5_tackles_exclusion_periods,compare_v2.research_phase5_dataset_runs,compare_v2.research_phase5_dataset_rows to service_role;
grant execute on function compare_v2.assert_phase5_import_complete(uuid),compare_v2.phase5_canonical_league_mapping_mismatches(uuid),compare_v2.materialize_phase5_sports_time_dataset(uuid,text,timestamptz),compare_v2.phase5_sports_time_feature_provenance(uuid,integer) to service_role;
comment on table compare_v2.research_phase5_imports is 'Immutable local-only sports-time import for SAVES_FT, TACKLES_FT, OFFSIDES_FT and RED_CARDS_FT; never availability-certified, shadow, inference or production.';
commit;
