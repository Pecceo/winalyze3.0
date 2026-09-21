begin;

-- Compare V2 remains private: the foundation is server-owned and intentionally
-- detached from legacy prediction, odds, calibration and backtest objects.
create schema if not exists compare_v2;
revoke all on schema compare_v2 from public, anon, authenticated;
grant usage on schema compare_v2 to service_role;
create table compare_v2.availability_ledger_epoch (
  singleton boolean primary key default true check (singleton),
  started_at timestamptz not null default clock_timestamp()
);
insert into compare_v2.availability_ledger_epoch(singleton) values (true);

create or replace function compare_v2.canonical_jsonb_sha256(p_value jsonb)
returns text language sql immutable strict security invoker
set search_path = pg_catalog, extensions, pg_temp
as $$ select encode(extensions.digest(convert_to(p_value::text, 'UTF8'), 'sha256'), 'hex'); $$;

create table compare_v2.source_contracts (
  relation_name text primary key check (relation_name ~ '^[a-z0-9_]+\.[a-z0-9_]+$'),
  classification text not null check (classification in ('allowed_raw', 'allowed_foundation')),
  rationale text not null check (length(btrim(rationale)) > 0),
  created_at timestamptz not null default clock_timestamp()
);
create table compare_v2.denied_source_relations (
  relation_name text primary key check (relation_name ~ '^[a-z0-9_]+\.[a-z0-9_]+$'),
  reason text not null default 'Compare V2 hard denylist',
  created_at timestamptz not null default clock_timestamp()
);
insert into compare_v2.source_contracts (relation_name, classification, rationale) values
  ('public.fixtures','allowed_raw','Fixture identity, schedule and final-result raw facts.'),
  ('public.match_statistics','allowed_raw','Raw completed-fixture statistic facts.'),
  ('public.events','allowed_raw','Raw fixture event facts.'),
  ('public.lineups','allowed_raw','Optional historical lineup facts.'),
  ('public.player_stats_match','allowed_raw','Optional historical player-match facts.'),
  ('public.sidelined','allowed_raw','Optional absence facts.'),
  ('public.referees','allowed_raw','Referee identity facts.'),
  ('public.team_coaches','allowed_raw','Coach-tenure facts.'),
  ('public.coaches','allowed_raw','Coach identity facts.'),
  ('public.leagues','allowed_raw','League identity facts.'),
  ('public.seasons','allowed_raw','Season identity facts.'),
  ('public.league_teams','allowed_raw','League-team membership facts.'),
  ('public.teams','allowed_raw','Team identity facts.'),
  ('compare_v2.availability_ledger','allowed_foundation','Append-only source revisions.'),
  ('compare_v2.score_semantics_policy','allowed_foundation','Versioned label policy.')
on conflict (relation_name) do nothing;
insert into compare_v2.denied_source_relations (relation_name) values
  ('public.ai_backtest_betting'),('public.ai_backtest_calibration'),('public.ai_backtest_decisions'),('public.ai_backtest_features'),('public.ai_backtest_lambdas'),('public.ai_backtest_league_avg'),('public.ai_backtest_predictions'),('public.ai_backtest_probs_1h'),('public.ai_backtest_probs_ft'),('public.ai_backtest_report'),('public.ai_backtest_signals'),('public.ai_backtest_team_matches'),('public.ai_bt2_bets'),('public.ai_bt2_core'),('public.ai_bt2_ctx'),('public.ai_bt2_elo'),('public.ai_bt2_feat'),('public.ai_bt2_fixagg_brier'),('public.ai_bt2_fixagg_roi'),('public.ai_bt2_lambdas'),('public.ai_bt2_lg'),('public.ai_bt2_matches'),('public.ai_bt2_pform'),('public.ai_bt2_picks'),('public.ai_bt2_pm_base'),('public.ai_bt2_pm_model'),('public.ai_bt2_pm_novig'),('public.ai_bt2_pm_picks'),('public.ai_bt2_preds'),('public.ai_bt2_probs'),('public.ai_bt2_rank'),('public.ai_bt2_ref'),('public.ai_bt2_report'),('public.ai_bt2_rest'),('public.ai_bt2_stats_preds'),('public.ai_bt2_xg'),('public.ai_shadow_emissions'),('public.ai_shadow_runs'),('public.ai_stats_analysis_queue'),('public.ai_stats_league_averages'),('public.ai_stats_league_shot_zone_averages'),('public.ai_stats_market_registry'),('public.ai_stats_player_shot_profile'),('public.ai_stats_team_shot_concession'),('public.dispersion_factors'),('public.feature_snapshots'),('public.fixture_mapping_sofascore'),('public.league_market_profiles'),('public.lineup_sync_runs'),('public.match_overview_generations'),('public.match_overview_localizations'),('public.observability_alerts'),('public.observability_daily_reports'),('public.observability_health_snapshots'),('public.odds_snapshots'),('public.prediction_ai'),('public.prediction_ai_calibration_links'),('public.prediction_ai_sniper'),('public.prediction_ai_sync_log'),('public.prediction_calibration_buckets'),('public.prediction_calibration_buckets_backup_20260326'),('public.prediction_calibration_buckets_backup_20260411'),('public.prediction_calibration_runs'),('public.prediction_calibrators'),('public.prediction_emissions'),('public.prediction_settlements'),('public.premium_odds'),('public.processed_fixtures'),('public.shotmap_import_runs'),('public.sofascore_matchup_mapping'),('public.sofascore_player_mapping'),('public.sofascore_shots_staging'),('public.sofascore_team_mapping'),('public.v_prediction_performance_base'),('public.vw_fixture_absences'),('public.vw_market_consensus_novig'),('public.vw_model_performance'),('public.vw_playable_performance'),('public.vw_player_importance'),('public.vw_team_quality_stats'),('public.vw_team_xg_stats'),('public.vw_value_bets_playable'),('public.vw_value_bets_staked'),('public.vw_value_bets_vs_consensus')
on conflict (relation_name) do nothing;

create or replace function compare_v2.assert_source_allowed(p_relation_name text)
returns void language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
begin
  if exists (select 1 from compare_v2.denied_source_relations where relation_name = p_relation_name) then raise exception using errcode='22023', message=format('compare_v2: denied source relation %s',p_relation_name); end if;
  if not exists (select 1 from compare_v2.source_contracts where relation_name = p_relation_name) then raise exception using errcode='22023', message=format('compare_v2: relation %s is not in the approved source contract',p_relation_name); end if;
end; $$;
create or replace function compare_v2.reject_mutation()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
begin raise exception using errcode='P0001', message=format('compare_v2: %I is append-only',tg_table_name); end; $$;

-- Definitions are immutable values. Their release state is represented only by
-- append-only lifecycle events, never by a mutable status column.
create table compare_v2.score_semantics_policy (
 policy_id text not null check(length(btrim(policy_id))>0), semantic_version text not null check(semantic_version~'^[0-9]+\.[0-9]+\.[0-9]+$'),
 rules jsonb not null check(jsonb_typeof(rules)='object' and rules?'UNKNOWN'), policy_hash text not null check(policy_hash~'^[0-9a-f]{64}$'),
 created_at timestamptz not null default clock_timestamp(), primary key(policy_id,semantic_version));
create table compare_v2.feature_registry (
 feature_key text not null check(length(btrim(feature_key))>0), semantic_version text not null check(semantic_version~'^[0-9]+\.[0-9]+\.[0-9]+$'),
 mathematical_definition text not null check(length(btrim(mathematical_definition))>0), raw_source_contract text[] not null check(cardinality(raw_source_contract)>0),
 availability_policy text not null check(length(btrim(availability_policy))>0), null_policy text not null check(length(btrim(null_policy))>0),
 feature_hash text not null check(feature_hash~'^[0-9a-f]{64}$'), code_commit text, created_at timestamptz not null default clock_timestamp(), primary key(feature_key,semantic_version));
create table compare_v2.formula_registry (
 formula_key text not null check(length(btrim(formula_key))>0), semantic_version text not null check(semantic_version~'^[0-9]+\.[0-9]+\.[0-9]+$'),
 target_key text not null check(length(btrim(target_key))>0), model_family text not null check(length(btrim(model_family))>0), input_feature_versions jsonb not null check(jsonb_typeof(input_feature_versions)='array'),
 temporal_policy text not null check(length(btrim(temporal_policy))>0), config_hash text not null check(config_hash~'^[0-9a-f]{64}$'), formula_hash text not null check(formula_hash~'^[0-9a-f]{64}$'),
 artifact_hash text check(artifact_hash is null or artifact_hash~'^[0-9a-f]{64}$'), code_commit text, created_at timestamptz not null default clock_timestamp(), primary key(formula_key,semantic_version));
create or replace function compare_v2.validate_definition_hash()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
declare v_expected text;
begin
 if tg_table_name='score_semantics_policy' then v_expected:=compare_v2.canonical_jsonb_sha256(jsonb_build_object('policy_id',new.policy_id,'semantic_version',new.semantic_version,'rules',new.rules)); if new.policy_hash<>v_expected then raise exception using errcode='22023',message='compare_v2: invalid canonical policy_hash';end if;
 elsif tg_table_name='feature_registry' then v_expected:=compare_v2.canonical_jsonb_sha256(jsonb_build_object('feature_key',new.feature_key,'semantic_version',new.semantic_version,'mathematical_definition',new.mathematical_definition,'raw_source_contract',to_jsonb(new.raw_source_contract),'availability_policy',new.availability_policy,'null_policy',new.null_policy,'code_commit',new.code_commit)); if new.feature_hash<>v_expected then raise exception using errcode='22023',message='compare_v2: invalid canonical feature_hash';end if;
 else v_expected:=compare_v2.canonical_jsonb_sha256(jsonb_build_object('formula_key',new.formula_key,'semantic_version',new.semantic_version,'target_key',new.target_key,'model_family',new.model_family,'input_feature_versions',new.input_feature_versions,'temporal_policy',new.temporal_policy,'config_hash',new.config_hash,'artifact_hash',new.artifact_hash,'code_commit',new.code_commit)); if new.formula_hash<>v_expected then raise exception using errcode='22023',message='compare_v2: invalid canonical formula_hash';end if; end if;
 return new; end; $$;
create trigger trg_score_policy_hash before insert on compare_v2.score_semantics_policy for each row execute function compare_v2.validate_definition_hash();
create trigger trg_feature_hash before insert on compare_v2.feature_registry for each row execute function compare_v2.validate_definition_hash();
create trigger trg_formula_hash before insert on compare_v2.formula_registry for each row execute function compare_v2.validate_definition_hash();

-- Bitemporal ledger. DB-owned ingested_at prevents client-side retroactive import claims.
create table compare_v2.availability_ledger (
 id bigint generated always as identity primary key, source_type text not null check(source_type in('fixture_schedule','fixture_result')), source_relation text not null,
 source_entity_key text not null check(length(btrim(source_entity_key))>0), source_revision_id text not null check(length(btrim(source_revision_id))>0),
 source_quality_state text not null check(source_quality_state in('certified','research_only','rejected')),
 availability_certification_basis text not null check(availability_certification_basis in('live_system_observation','externally_attested_archive','historical_backfill_unverified','rejected_source')),
 attestation_type text, attestation_reference text, attestation_verifier text,
 source_receipt_hash text check(source_receipt_hash is null or source_receipt_hash~'^[0-9a-f]{64}$'), temporal_kind text not null check(temporal_kind in('observed_event','future_knowledge')),
 event_time timestamptz not null, first_available_at timestamptz not null, provider_first_available_at timestamptz, ingested_at timestamptz not null default clock_timestamp(), valid_from timestamptz not null, valid_to timestamptz,
 payload jsonb not null check(jsonb_typeof(payload)='object'), payload_hash text not null check(payload_hash~'^[0-9a-f]{64}$'), created_at timestamptz not null default clock_timestamp(),
 unique(source_type,source_entity_key,source_revision_id), check(valid_from<=coalesce(valid_to,'infinity'::timestamptz)),
 check((temporal_kind='observed_event' and event_time<=first_available_at) or (temporal_kind='future_knowledge' and first_available_at<=event_time)));
create index availability_ledger_as_of_idx on compare_v2.availability_ledger(source_type,source_entity_key,first_available_at desc,id desc);
create or replace function compare_v2.availability_ledger_validate()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
declare v_fixture_id text; v_epoch timestamptz; v_provider_first_available_at timestamptz;
begin
 v_provider_first_available_at:=new.first_available_at; new.ingested_at:=clock_timestamp(); perform compare_v2.assert_source_allowed(new.source_relation);
 if new.payload_hash<>compare_v2.canonical_jsonb_sha256(new.payload) then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid canonical payload_hash';end if;
 select started_at into v_epoch from compare_v2.availability_ledger_epoch where singleton;
 if new.source_quality_state='certified' then
  if new.availability_certification_basis<>'live_system_observation' then raise exception using errcode='22023',message='compare_v2.availability_ledger: certified revisions currently require live_system_observation';end if;
  new.provider_first_available_at:=v_provider_first_available_at;
  new.first_available_at:=new.ingested_at;
  new.valid_from:=new.ingested_at;
  if new.first_available_at<v_epoch then raise exception using errcode='22023',message='compare_v2.availability_ledger: live certification requires ledger epoch';end if;
  if new.source_receipt_hash is not null or new.attestation_type is not null or new.attestation_reference is not null or new.attestation_verifier is not null then raise exception using errcode='22023',message='compare_v2.availability_ledger: live certification cannot be supplied as external attestation';end if;
 elsif new.availability_certification_basis='externally_attested_archive' then
  if new.source_quality_state<>'research_only' or new.attestation_type is null or new.attestation_reference is null or new.attestation_verifier is null then raise exception using errcode='22023',message='compare_v2.availability_ledger: unattested archive must remain research_only with declared attestation metadata';end if;
 elsif new.availability_certification_basis='historical_backfill_unverified' then
  if new.source_quality_state<>'research_only' then raise exception using errcode='22023',message='compare_v2.availability_ledger: historical backfill must be research_only';end if;
 elsif new.source_quality_state<>'rejected' then raise exception using errcode='22023',message='compare_v2.availability_ledger: non-certified data must be explicit historical_backfill_unverified'; end if;
 if not(new.payload?'fixture_id') or coalesce(new.payload->>'fixture_id','')!~'^[0-9]+$' then raise exception using errcode='22023',message='compare_v2.availability_ledger: payload.fixture_id must be a non-negative integer';end if;
 v_fixture_id:=new.payload->>'fixture_id'; if new.source_entity_key<>'fixture:'||v_fixture_id then raise exception using errcode='22023',message='compare_v2.availability_ledger: source_entity_key must match payload.fixture_id';end if;
 if new.source_type='fixture_schedule' then
  if new.source_relation<>'public.fixtures' or new.temporal_kind<>'future_knowledge' or not(new.payload?&array['league_id','season_id','home_team_id','away_team_id','kickoff_at']) or (new.payload->>'kickoff_at')::timestamptz<>new.event_time then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid fixture_schedule source contract';end if;
 else
  if new.source_relation<>'public.fixtures' or new.temporal_kind<>'observed_event' or not(new.payload?&array['league_id','season_id','home_team_id','away_team_id','kickoff_at','status','score_home','score_away','score_semantics']) or coalesce(new.payload->>'score_home','')!~'^[0-9]+$' or coalesce(new.payload->>'score_away','')!~'^[0-9]+$' or new.event_time<(new.payload->>'kickoff_at')::timestamptz then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid fixture_result source contract';end if; end if;
 return new; end; $$;
create trigger trg_availability_ledger_validate before insert on compare_v2.availability_ledger for each row execute function compare_v2.availability_ledger_validate();
create trigger trg_availability_ledger_immutable_update before update on compare_v2.availability_ledger for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_ledger_immutable_delete before delete on compare_v2.availability_ledger for each row execute function compare_v2.reject_mutation();

create table compare_v2.availability_revision_events (
 id bigint generated always as identity primary key, ledger_id bigint not null references compare_v2.availability_ledger(id) on delete restrict,
 event_type text not null check(event_type in('submitted','certified','invalidated')), event_at timestamptz not null default clock_timestamp(),
 recorded_at timestamptz not null default clock_timestamp(), payload_hash text not null check(payload_hash~'^[0-9a-f]{64}$'), reason text, created_at timestamptz not null default clock_timestamp(),
 unique(ledger_id,event_type));
create index availability_revision_events_latest_idx on compare_v2.availability_revision_events(ledger_id,event_at desc,id desc);
create or replace function compare_v2.validate_availability_revision_event()
returns trigger language plpgsql security invoker set search_path = compare_v2, pg_temp as $$
declare v_ledger compare_v2.availability_ledger%rowtype; v_previous text;
begin
 select * into v_ledger from compare_v2.availability_ledger where id=new.ledger_id;
 if not found or new.payload_hash<>v_ledger.payload_hash then raise exception using errcode='22023',message='compare_v2: revision event payload hash does not match ledger revision';end if;
 perform pg_advisory_xact_lock(new.ledger_id);
 new.recorded_at:=clock_timestamp();
 new.event_at:=new.recorded_at;
 if new.event_at < v_ledger.first_available_at then raise exception using errcode='22023',message='compare_v2: lifecycle receipt cannot predate source availability';end if;
 select event_type into v_previous from compare_v2.availability_revision_events where ledger_id=new.ledger_id order by event_at desc,id desc limit 1;
 if v_previous is null and new.event_type<>'submitted' then raise exception using errcode='22023',message='compare_v2: lifecycle must begin submitted';end if;
 if v_previous='submitted' and new.event_type not in('certified','invalidated') then raise exception using errcode='22023',message='compare_v2: submitted revision can only be certified or invalidated';end if;
 if v_previous='certified' and new.event_type<>'invalidated' then raise exception using errcode='22023',message='compare_v2: certified revision can only be invalidated';end if;
 if v_previous='invalidated' then raise exception using errcode='22023',message='compare_v2: invalidated revision is terminal';end if;
 if new.event_type='certified' and (v_ledger.source_quality_state<>'certified' or v_ledger.availability_certification_basis<>'live_system_observation') then raise exception using errcode='22023',message='compare_v2: only live_system_observation revisions can be certified';end if;
 return new; end; $$;
create trigger trg_availability_revision_events_validate before insert on compare_v2.availability_revision_events for each row execute function compare_v2.validate_availability_revision_event();
create trigger trg_availability_revision_events_immutable_update before update on compare_v2.availability_revision_events for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_revision_events_immutable_delete before delete on compare_v2.availability_revision_events for each row execute function compare_v2.reject_mutation();
create or replace function compare_v2.availability_revision_is_certified(p_ledger_id bigint,p_as_of timestamptz)
returns boolean language sql stable security invoker set search_path=compare_v2,pg_temp as $$
 select ledger.source_quality_state='certified' and ledger.availability_certification_basis='live_system_observation' and event.event_type='certified' from compare_v2.availability_ledger ledger join lateral(select event_type from compare_v2.availability_revision_events where ledger_id=ledger.id and event_at<=p_as_of order by event_at desc,id desc limit 1) event on true where ledger.id=p_ledger_id; $$;

create table compare_v2.definition_lifecycle_events (
 id bigint generated always as identity primary key, definition_kind text not null check(definition_kind in('score_policy','feature','formula')),
 definition_key text not null, semantic_version text not null check(semantic_version~'^[0-9]+\.[0-9]+\.[0-9]+$'),
 event_type text not null check(event_type in('submitted','approved','retired')), event_at timestamptz not null default clock_timestamp(),
 definition_hash text not null check(definition_hash~'^[0-9a-f]{64}$'), reason text, created_at timestamptz not null default clock_timestamp(),
 unique(definition_kind,definition_key,semantic_version,event_type));
create index definition_lifecycle_events_latest_idx on compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_at desc,id desc);
create or replace function compare_v2.definition_hash_for(p_kind text,p_key text,p_version text)
returns text language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare v_hash text; begin
 if p_kind='score_policy' then select policy_hash into v_hash from compare_v2.score_semantics_policy where policy_id=p_key and semantic_version=p_version;
 elsif p_kind='feature' then select feature_hash into v_hash from compare_v2.feature_registry where feature_key=p_key and semantic_version=p_version;
 elsif p_kind='formula' then select formula_hash into v_hash from compare_v2.formula_registry where formula_key=p_key and semantic_version=p_version; end if; return v_hash; end; $$;
create or replace function compare_v2.validate_definition_lifecycle_event()
returns trigger language plpgsql security invoker set search_path=compare_v2,pg_temp as $$
declare v_expected text; v_previous text; begin
 perform pg_advisory_xact_lock(hashtextextended(new.definition_kind||':'||new.definition_key||':'||new.semantic_version,0));
 v_expected:=compare_v2.definition_hash_for(new.definition_kind,new.definition_key,new.semantic_version);
 if v_expected is null or new.definition_hash<>v_expected then raise exception using errcode='22023',message='compare_v2: lifecycle hash does not match immutable definition';end if;
 new.event_at:=clock_timestamp(); select event_type into v_previous from compare_v2.definition_lifecycle_events where definition_kind=new.definition_kind and definition_key=new.definition_key and semantic_version=new.semantic_version order by event_at desc,id desc limit 1;
 if v_previous is null and new.event_type<>'submitted' then raise exception using errcode='22023',message='compare_v2: definition lifecycle must begin submitted';end if;
 if v_previous='submitted' and new.event_type<>'approved' then raise exception using errcode='22023',message='compare_v2: submitted definition can only be approved';end if;
 if v_previous='approved' and new.event_type<>'retired' then raise exception using errcode='22023',message='compare_v2: approved definition can only be retired';end if;
 if v_previous='retired' then raise exception using errcode='22023',message='compare_v2: retired definition is terminal';end if; return new; end; $$;
create trigger trg_definition_lifecycle_events_validate before insert on compare_v2.definition_lifecycle_events for each row execute function compare_v2.validate_definition_lifecycle_event();
create trigger trg_definition_lifecycle_events_immutable_update before update on compare_v2.definition_lifecycle_events for each row execute function compare_v2.reject_mutation();
create trigger trg_definition_lifecycle_events_immutable_delete before delete on compare_v2.definition_lifecycle_events for each row execute function compare_v2.reject_mutation();
create or replace function compare_v2.definition_is_approved(p_kind text,p_key text,p_version text,p_as_of timestamptz)
returns boolean language sql stable security invoker set search_path=compare_v2,pg_temp as $$
 select event_type='approved' from(select event_type from compare_v2.definition_lifecycle_events where definition_kind=p_kind and definition_key=p_key and semantic_version=p_version and event_at<=p_as_of order by event_at desc,id desc limit 1) latest; $$;

with d as (select 'goal_ft_90'::text policy_id,'1.0.0'::text semantic_version,jsonb_build_object(
 'FT',jsonb_build_object('canonical_final',true,'permits_goal_ft_90_when_regulation_score',true,'terminal_without_sporting_label',false),
 'AET',jsonb_build_object('canonical_final',true,'permits_goal_ft_90_when_regulation_score',true,'terminal_without_sporting_label',false),
 'PEN',jsonb_build_object('canonical_final',true,'permits_goal_ft_90_when_regulation_score',true,'terminal_without_sporting_label',false),
 'FTP',jsonb_build_object('canonical_final',true,'permits_goal_ft_90_when_regulation_score',true,'terminal_without_sporting_label',false),
 'FT_PEN',jsonb_build_object('canonical_final',true,'permits_goal_ft_90_when_regulation_score',true,'terminal_without_sporting_label',false),
 'AWARDED',jsonb_build_object('canonical_final',false,'permits_goal_ft_90_when_regulation_score',false,'terminal_without_sporting_label',true),
 'WO',jsonb_build_object('canonical_final',false,'permits_goal_ft_90_when_regulation_score',false,'terminal_without_sporting_label',true),
 'POSTPONED',jsonb_build_object('canonical_final',false,'permits_goal_ft_90_when_regulation_score',false,'terminal_without_sporting_label',false),
 'CANCL',jsonb_build_object('canonical_final',false,'permits_goal_ft_90_when_regulation_score',false,'terminal_without_sporting_label',false),
 'UNKNOWN',jsonb_build_object('canonical_final',false,'permits_goal_ft_90_when_regulation_score',false,'terminal_without_sporting_label',false)) rules)
insert into compare_v2.score_semantics_policy(policy_id,semantic_version,rules,policy_hash) select policy_id,semantic_version,rules,compare_v2.canonical_jsonb_sha256(jsonb_build_object('policy_id',policy_id,'semantic_version',semantic_version,'rules',rules)) from d;
create or replace function compare_v2.resolve_goal_ft_90_label(p_status text,p_score_home integer,p_score_away integer,p_score_semantics text,p_policy_id text default 'goal_ft_90',p_semantic_version text default '1.0.0')
returns table(normalized_status text,canonical_final boolean,label_eligible boolean,exclusion_reason text,home_goals integer,away_goals integer,one_x_two text)
language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare v_rule jsonb; v_status text:=upper(btrim(coalesce(p_status,''))); begin
 select coalesce(rules->nullif(v_status,''),rules->'UNKNOWN') into v_rule from compare_v2.score_semantics_policy where policy_id=p_policy_id and semantic_version=p_semantic_version;
 if v_rule is null then raise exception using errcode='22023',message='compare_v2.resolve_goal_ft_90_label: unknown policy version';end if;
 normalized_status:=coalesce(nullif(v_status,''),'UNKNOWN'); canonical_final:=coalesce((v_rule->>'canonical_final')::boolean,false); label_eligible:=false; home_goals:=null;away_goals:=null;one_x_two:=null;
 if coalesce((v_rule->>'terminal_without_sporting_label')::boolean,false) then exclusion_reason:='terminal_without_sporting_label';
 elsif not canonical_final then exclusion_reason:='non_canonical_final_status';
 elsif p_score_semantics is distinct from 'REGULATION_90' then exclusion_reason:='score_not_explicitly_regulation_90';
 elsif p_score_home is null or p_score_away is null or p_score_home<0 or p_score_away<0 then exclusion_reason:='invalid_score';
 elsif not coalesce((v_rule->>'permits_goal_ft_90_when_regulation_score')::boolean,false) then exclusion_reason:='policy_excludes_status';
 else label_eligible:=true; exclusion_reason:=null; home_goals:=p_score_home;away_goals:=p_score_away;one_x_two:=case when p_score_home>p_score_away then 'H' when p_score_home=p_score_away then 'D' else 'A' end; end if; return next; end; $$;
create or replace function compare_v2.reconcile_goal_ft_90_result(p_ledger_id bigint)
returns table(ledger_id bigint,fixture_id integer,reconciliation_status text,label_eligible boolean,exclusion_reason text)
language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare v_ledger compare_v2.availability_ledger%rowtype;v_label record;begin select * into v_ledger from compare_v2.availability_ledger where id=p_ledger_id and source_type='fixture_result';if not found then raise exception using errcode='22023',message='compare_v2.reconcile_goal_ft_90_result: fixture_result ledger revision not found';end if;select * into v_label from compare_v2.resolve_goal_ft_90_label(v_ledger.payload->>'status',(v_ledger.payload->>'score_home')::integer,(v_ledger.payload->>'score_away')::integer,v_ledger.payload->>'score_semantics');ledger_id:=v_ledger.id;fixture_id:=(v_ledger.payload->>'fixture_id')::integer;label_eligible:=v_label.label_eligible;exclusion_reason:=v_label.exclusion_reason;reconciliation_status:=case when v_label.label_eligible then 'eligible_90m_label' when v_label.exclusion_reason in('score_not_explicitly_regulation_90','terminal_without_sporting_label','non_canonical_final_status','policy_excludes_status') then 'excluded_by_policy' else 'invalid_payload'end;return next;end;$$;

with d as (select 'goal_1x2_point_in_time'::text feature_key,'1.0.0'::text semantic_version,'Availability-certified league and team GOAL_FT_90 counts prior to target kickoff, excluding target fixture.'::text mathematical_definition,array['compare_v2.availability_ledger','compare_v2.score_semantics_policy']::text[] raw_source_contract,'Ledger source_quality_state=certified, certified lifecycle at forecast time, first_available_at <= forecast_emitted_at, effective validity and event_time < kickoff.'::text availability_policy,'Unlabelled, invalid, non-certified or invalidated revisions are excluded; absence is not coerced to a result.'::text null_policy,null::text code_commit)
insert into compare_v2.feature_registry(feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy,feature_hash,code_commit) select feature_key,semantic_version,mathematical_definition,raw_source_contract,availability_policy,null_policy,compare_v2.canonical_jsonb_sha256(jsonb_build_object('feature_key',feature_key,'semantic_version',semantic_version,'mathematical_definition',mathematical_definition,'raw_source_contract',to_jsonb(raw_source_contract),'availability_policy',availability_policy,'null_policy',null_policy,'code_commit',code_commit)),code_commit from d;
with d as (select 'goal_1x2_candidate_set'::text formula_key,'1.0.0'::text semantic_version,'GOAL_FT_90|1X2_FT_90'::text target_key,'candidate_set'::text model_family,jsonb_build_array(jsonb_build_object('feature_key','goal_1x2_point_in_time','semantic_version','1.0.0')) input_feature_versions,'Availability-certified temporal policy; no trained artifact exists in Phase 1.'::text temporal_policy,compare_v2.canonical_jsonb_sha256(jsonb_build_object('candidate_families',jsonb_build_array('Poisson','Negative Binomial','Dixon-Coles','bivariate Poisson','hurdle','zero-inflated','direct_1X2'))) config_hash,null::text artifact_hash,null::text code_commit)
insert into compare_v2.formula_registry(formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config_hash,formula_hash,artifact_hash,code_commit) select formula_key,semantic_version,target_key,model_family,input_feature_versions,temporal_policy,config_hash,compare_v2.canonical_jsonb_sha256(jsonb_build_object('formula_key',formula_key,'semantic_version',semantic_version,'target_key',target_key,'model_family',model_family,'input_feature_versions',input_feature_versions,'temporal_policy',temporal_policy,'config_hash',config_hash,'artifact_hash',artifact_hash,'code_commit',code_commit)),artifact_hash,code_commit from d;
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason) select 'score_policy',policy_id,semantic_version,'submitted',policy_hash,'Phase 1 canonical policy definition' from compare_v2.score_semantics_policy;
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason) select 'score_policy',policy_id,semantic_version,'approved',policy_hash,'Approved for Phase 1 label reconciliation' from compare_v2.score_semantics_policy;
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason) select 'feature',feature_key,semantic_version,'submitted',feature_hash,'Phase 1 builder definition' from compare_v2.feature_registry;
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason) select 'feature',feature_key,semantic_version,'approved',feature_hash,'Approved for Phase 1 foundation builder' from compare_v2.feature_registry;
insert into compare_v2.definition_lifecycle_events(definition_kind,definition_key,semantic_version,event_type,definition_hash,reason) select 'formula',formula_key,semantic_version,'submitted',formula_hash,'Candidate registry only; no training in Phase 1' from compare_v2.formula_registry;

create or replace function compare_v2.build_goal_1x2_feature_snapshot(p_fixture_id integer,p_forecast_emitted_at timestamptz,p_feature_key text default 'goal_1x2_point_in_time',p_semantic_version text default '1.0.0',p_definition_approved_as_of timestamptz default clock_timestamp())
returns table(fixture_id integer,forecast_emitted_at timestamptz,definition_approved_as_of timestamptz,kickoff timestamptz,league_id integer,season_id integer,home_team_id integer,away_team_id integer,feature_key text,semantic_version text,source_ledger_cutoff timestamptz,home_matches integer,home_goals_for numeric,home_goals_against numeric,away_matches integer,away_goals_for numeric,away_goals_against numeric,league_matches integer,league_home_goals numeric,league_away_goals numeric,source_revision_count integer,source_revision_set jsonb,source_revision_set_hash text)
language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare v_target compare_v2.availability_ledger%rowtype;v_kickoff timestamptz;v_league_id integer;v_season_id integer;v_home_team_id integer;v_away_team_id integer;begin
 perform compare_v2.assert_source_allowed('compare_v2.availability_ledger');perform compare_v2.assert_source_allowed('compare_v2.score_semantics_policy');
 if p_forecast_emitted_at is null or p_definition_approved_as_of is null then raise exception using errcode='22023',message='compare_v2.build_goal_1x2_feature_snapshot: forecast_emitted_at and definition_approved_as_of are required';end if;
 if not compare_v2.definition_is_approved('feature',p_feature_key,p_semantic_version,p_definition_approved_as_of) then raise exception using errcode='22023',message='compare_v2.build_goal_1x2_feature_snapshot: feature version is not approved as of definition_approved_as_of';end if;
 select ledger.* into v_target from compare_v2.availability_ledger ledger where ledger.source_type='fixture_schedule' and ledger.source_entity_key='fixture:'||p_fixture_id::text and ledger.source_quality_state='certified' and ledger.availability_certification_basis='live_system_observation' and compare_v2.availability_revision_is_certified(ledger.id,p_forecast_emitted_at) and ledger.first_available_at<=p_forecast_emitted_at and ledger.valid_from<=p_forecast_emitted_at and(ledger.valid_to is null or p_forecast_emitted_at<ledger.valid_to) order by ledger.first_available_at desc,ledger.id desc limit 1;
 if not found then raise exception using errcode='22023',message='compare_v2.build_goal_1x2_feature_snapshot: no certified target schedule revision';end if;
 v_kickoff:=(v_target.payload->>'kickoff_at')::timestamptz;v_league_id:=(v_target.payload->>'league_id')::integer;v_season_id:=(v_target.payload->>'season_id')::integer;v_home_team_id:=(v_target.payload->>'home_team_id')::integer;v_away_team_id:=(v_target.payload->>'away_team_id')::integer;
 if p_forecast_emitted_at>=v_kickoff then raise exception using errcode='22023',message='compare_v2.build_goal_1x2_feature_snapshot: forecast must be emitted before kickoff';end if;
 return query with effective_results as(
  select distinct on(ledger.source_entity_key) ledger.id,ledger.source_entity_key,ledger.source_revision_id,ledger.payload,ledger.payload_hash,ledger.event_time,ledger.first_available_at from compare_v2.availability_ledger ledger where ledger.source_type='fixture_result' and ledger.source_entity_key<>'fixture:'||p_fixture_id::text and ledger.source_quality_state='certified' and ledger.availability_certification_basis='live_system_observation' and compare_v2.availability_revision_is_certified(ledger.id,p_forecast_emitted_at) and ledger.first_available_at<=p_forecast_emitted_at and ledger.valid_from<=p_forecast_emitted_at and(ledger.valid_to is null or p_forecast_emitted_at<ledger.valid_to) and ledger.event_time<v_kickoff order by ledger.source_entity_key,ledger.first_available_at desc,ledger.id desc
 ),labelled_results as(
  select result.*,label.home_goals,label.away_goals from effective_results result cross join lateral compare_v2.resolve_goal_ft_90_label(result.payload->>'status',(result.payload->>'score_home')::integer,(result.payload->>'score_away')::integer,result.payload->>'score_semantics') label where label.label_eligible and(result.payload->>'league_id')::integer=v_league_id and(result.payload->>'season_id')::integer=v_season_id
 ),provenance as(
  select jsonb_agg(item order by item->>'source_type',item->>'source_entity_key',(item->>'ledger_id')::bigint) revision_set from(select jsonb_build_object('ledger_id',v_target.id,'source_type',v_target.source_type,'source_entity_key',v_target.source_entity_key,'source_revision_id',v_target.source_revision_id,'payload_hash',v_target.payload_hash,'first_available_at',v_target.first_available_at)item union all select jsonb_build_object('ledger_id',id,'source_type','fixture_result','source_entity_key',source_entity_key,'source_revision_id',source_revision_id,'payload_hash',payload_hash,'first_available_at',first_available_at)from labelled_results)items
 ),stats as(
  select count(*)filter(where(payload->>'home_team_id')::integer=v_home_team_id or(payload->>'away_team_id')::integer=v_home_team_id)::integer home_matches,coalesce(sum(case when(payload->>'home_team_id')::integer=v_home_team_id then home_goals when(payload->>'away_team_id')::integer=v_home_team_id then away_goals end),0)::numeric home_goals_for,coalesce(sum(case when(payload->>'home_team_id')::integer=v_home_team_id then away_goals when(payload->>'away_team_id')::integer=v_home_team_id then home_goals end),0)::numeric home_goals_against,count(*)filter(where(payload->>'home_team_id')::integer=v_away_team_id or(payload->>'away_team_id')::integer=v_away_team_id)::integer away_matches,coalesce(sum(case when(payload->>'home_team_id')::integer=v_away_team_id then home_goals when(payload->>'away_team_id')::integer=v_away_team_id then away_goals end),0)::numeric away_goals_for,coalesce(sum(case when(payload->>'home_team_id')::integer=v_away_team_id then away_goals when(payload->>'away_team_id')::integer=v_away_team_id then home_goals end),0)::numeric away_goals_against,count(*)::integer league_matches,coalesce(sum(home_goals),0)::numeric league_home_goals,coalesce(sum(away_goals),0)::numeric league_away_goals from labelled_results
 )select p_fixture_id,p_forecast_emitted_at,p_definition_approved_as_of,v_kickoff,v_league_id,v_season_id,v_home_team_id,v_away_team_id,p_feature_key,p_semantic_version,p_forecast_emitted_at,stats.home_matches,stats.home_goals_for,stats.home_goals_against,stats.away_matches,stats.away_goals_for,stats.away_goals_against,stats.league_matches,stats.league_home_goals,stats.league_away_goals,jsonb_array_length(provenance.revision_set)::integer,provenance.revision_set,compare_v2.canonical_jsonb_sha256(provenance.revision_set)from stats cross join provenance;
end; $$;

-- Research-only sports-time builder. It intentionally ignores availability
-- certification and is not a shadow or production input.
create or replace function compare_v2.build_goal_1x2_sports_time_snapshot(p_fixture_id integer)
returns table(fixture_id integer,kickoff timestamptz,league_id integer,season_id integer,league_matches integer)
language plpgsql stable security invoker set search_path=compare_v2,pg_temp as $$
declare v_target compare_v2.availability_ledger%rowtype; v_kickoff timestamptz; v_league_id integer; v_season_id integer;
begin
 select * into v_target from compare_v2.availability_ledger where source_type='fixture_schedule' and source_entity_key='fixture:'||p_fixture_id::text order by event_time desc,id desc limit 1;
 if not found then raise exception using errcode='22023',message='compare_v2.build_goal_1x2_sports_time_snapshot: target schedule not found';end if;
 v_kickoff:=(v_target.payload->>'kickoff_at')::timestamptz;v_league_id:=(v_target.payload->>'league_id')::integer;v_season_id:=(v_target.payload->>'season_id')::integer;
 return query with labelled as(
  select ledger.payload from compare_v2.availability_ledger ledger cross join lateral compare_v2.resolve_goal_ft_90_label(ledger.payload->>'status',(ledger.payload->>'score_home')::integer,(ledger.payload->>'score_away')::integer,ledger.payload->>'score_semantics') label
  where ledger.source_type='fixture_result' and ledger.source_entity_key<>'fixture:'||p_fixture_id::text and ledger.event_time<v_kickoff and(label.label_eligible) and(ledger.payload->>'league_id')::integer=v_league_id and(ledger.payload->>'season_id')::integer=v_season_id
 )select p_fixture_id,v_kickoff,v_league_id,v_season_id,count(*)::integer from labelled;
end; $$;

create trigger trg_source_contracts_immutable_update before update on compare_v2.source_contracts for each row execute function compare_v2.reject_mutation();
create trigger trg_source_contracts_immutable_delete before delete on compare_v2.source_contracts for each row execute function compare_v2.reject_mutation();
create trigger trg_denied_source_relations_immutable_update before update on compare_v2.denied_source_relations for each row execute function compare_v2.reject_mutation();
create trigger trg_denied_source_relations_immutable_delete before delete on compare_v2.denied_source_relations for each row execute function compare_v2.reject_mutation();
create trigger trg_score_policy_immutable_update before update on compare_v2.score_semantics_policy for each row execute function compare_v2.reject_mutation();
create trigger trg_score_policy_immutable_delete before delete on compare_v2.score_semantics_policy for each row execute function compare_v2.reject_mutation();
create trigger trg_feature_immutable_update before update on compare_v2.feature_registry for each row execute function compare_v2.reject_mutation();
create trigger trg_feature_immutable_delete before delete on compare_v2.feature_registry for each row execute function compare_v2.reject_mutation();
create trigger trg_formula_immutable_update before update on compare_v2.formula_registry for each row execute function compare_v2.reject_mutation();
create trigger trg_formula_immutable_delete before delete on compare_v2.formula_registry for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_ledger_epoch_immutable_update before update on compare_v2.availability_ledger_epoch for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_ledger_epoch_immutable_delete before delete on compare_v2.availability_ledger_epoch for each row execute function compare_v2.reject_mutation();
revoke all on all tables in schema compare_v2 from public,anon,authenticated;
revoke all on all sequences in schema compare_v2 from public,anon,authenticated;
revoke all on all functions in schema compare_v2 from public,anon,authenticated;
grant all privileges on all tables in schema compare_v2 to service_role;
grant all privileges on all sequences in schema compare_v2 to service_role;
grant execute on all functions in schema compare_v2 to service_role;
alter default privileges for role postgres in schema compare_v2 revoke all on tables from public,anon,authenticated;
alter default privileges for role postgres in schema compare_v2 revoke all on sequences from public,anon,authenticated;
alter default privileges for role postgres in schema compare_v2 revoke all on functions from public,anon,authenticated;
alter default privileges for role postgres in schema compare_v2 grant all on tables to service_role;
alter default privileges for role postgres in schema compare_v2 grant all on sequences to service_role;
alter default privileges for role postgres in schema compare_v2 grant execute on functions to service_role;
alter table compare_v2.source_contracts enable row level security;
alter table compare_v2.denied_source_relations enable row level security;
alter table compare_v2.availability_ledger_epoch enable row level security;
alter table compare_v2.availability_ledger enable row level security;
alter table compare_v2.availability_revision_events enable row level security;
alter table compare_v2.score_semantics_policy enable row level security;
alter table compare_v2.feature_registry enable row level security;
alter table compare_v2.formula_registry enable row level security;
alter table compare_v2.definition_lifecycle_events enable row level security;
comment on schema compare_v2 is 'Private, append-only Compare V2 data foundation. No legacy prediction, odds, calibration or backtest source is permitted.';
comment on table compare_v2.availability_ledger is 'Bitemporal source revisions. DB-owned ingested_at rejects retroactive ingestion claims; only certified lifecycle revisions are builder-eligible.';
comment on table compare_v2.availability_revision_events is 'Append-only submitted/certified/invalidated lifecycle for ledger revisions.';
comment on table compare_v2.definition_lifecycle_events is 'Append-only submitted/approved/retired lifecycle; definitions themselves are immutable.';
commit;
