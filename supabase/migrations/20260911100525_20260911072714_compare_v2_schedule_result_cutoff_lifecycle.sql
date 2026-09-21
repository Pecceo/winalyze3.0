begin;

-- Phase 7.6B1: additive, prospective-only capture for the two source types
-- still required by the availability-gated scorer.  This migration intentionally
-- does not activate either capture path and contains no historical bootstrap.
set local lock_timeout = '5s';
set local statement_timeout = '120s';

-- Each source type has its own immutable activation history.  A global ledger
-- epoch says when availability certification infrastructure exists; these
-- source-specific epochs say when a writer is authorised to create evidence.
create table compare_v2.fixture_schedule_capture_control_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('ACTIVATED','DISABLED')),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by name not null default session_user,
  provenance jsonb not null check (jsonb_typeof(provenance) = 'object')
);
create table compare_v2.fixture_result_capture_control_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('ACTIVATED','DISABLED')),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by name not null default session_user,
  provenance jsonb not null check (jsonb_typeof(provenance) = 'object')
);

create or replace function compare_v2.capture_control_active_epoch(p_source_type text)
returns timestamptz
language sql
stable
security invoker
set search_path = compare_v2, pg_temp
as $$
  select case p_source_type
    when 'fixture_schedule' then (
      select recorded_at from compare_v2.fixture_schedule_capture_control_events
      order by id desc limit 1
    )
    when 'fixture_result' then (
      select recorded_at from compare_v2.fixture_result_capture_control_events
      order by id desc limit 1
    )
    else null
  end
  where case p_source_type
    when 'fixture_schedule' then coalesce((select event_type from compare_v2.fixture_schedule_capture_control_events order by id desc limit 1), 'DISABLED') = 'ACTIVATED'
    when 'fixture_result' then coalesce((select event_type from compare_v2.fixture_result_capture_control_events order by id desc limit 1), 'DISABLED') = 'ACTIVATED'
    else false
  end;
$$;

create or replace function compare_v2.fixture_schedule_capture_active_epoch()
returns timestamptz language sql stable security invoker
set search_path = compare_v2, pg_temp
as $$ select compare_v2.capture_control_active_epoch('fixture_schedule') $$;

create or replace function compare_v2.fixture_result_capture_active_epoch()
returns timestamptz language sql stable security invoker
set search_path = compare_v2, pg_temp
as $$ select compare_v2.capture_control_active_epoch('fixture_result') $$;

-- Operators will call these only in a later explicit activation phase.  They
-- require provenance and use the DB clock; no caller can submit an epoch.
create or replace function compare_v2.activate_fixture_schedule_capture(p_provenance jsonb)
returns table(activated_event_id bigint, activated_at timestamptz)
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_event compare_v2.fixture_schedule_capture_control_events%rowtype;
begin
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023', message='compare_v2: schedule capture activation provenance is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_schedule_capture_control', 0));
  if compare_v2.fixture_schedule_capture_active_epoch() is not null then
    raise exception using errcode='22023', message='compare_v2: fixture_schedule capture is already active';
  end if;
  insert into compare_v2.fixture_schedule_capture_control_events(event_type, provenance)
  values ('ACTIVATED', p_provenance) returning * into v_event;
  return query select v_event.id, v_event.recorded_at;
end;
$$;

create or replace function compare_v2.activate_fixture_result_capture(p_provenance jsonb)
returns table(activated_event_id bigint, activated_at timestamptz)
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_event compare_v2.fixture_result_capture_control_events%rowtype;
begin
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023', message='compare_v2: result capture activation provenance is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_result_capture_control', 0));
  if compare_v2.fixture_result_capture_active_epoch() is not null then
    raise exception using errcode='22023', message='compare_v2: fixture_result capture is already active';
  end if;
  insert into compare_v2.fixture_result_capture_control_events(event_type, provenance)
  values ('ACTIVATED', p_provenance) returning * into v_event;
  return query select v_event.id, v_event.recorded_at;
end;
$$;

create or replace function compare_v2.disable_fixture_schedule_capture(p_provenance jsonb)
returns table(disabled_event_id bigint, disabled_at timestamptz)
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_event compare_v2.fixture_schedule_capture_control_events%rowtype;
begin
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023', message='compare_v2: schedule capture disable provenance is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_schedule_capture_control', 0));
  if compare_v2.fixture_schedule_capture_active_epoch() is null then
    raise exception using errcode='22023', message='compare_v2: fixture_schedule capture is not active';
  end if;
  insert into compare_v2.fixture_schedule_capture_control_events(event_type, provenance)
  values ('DISABLED', p_provenance) returning * into v_event;
  return query select v_event.id, v_event.recorded_at;
end;
$$;

create or replace function compare_v2.disable_fixture_result_capture(p_provenance jsonb)
returns table(disabled_event_id bigint, disabled_at timestamptz)
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_event compare_v2.fixture_result_capture_control_events%rowtype;
begin
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode='22023', message='compare_v2: result capture disable provenance is incomplete';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_result_capture_control', 0));
  if compare_v2.fixture_result_capture_active_epoch() is null then
    raise exception using errcode='22023', message='compare_v2: fixture_result capture is not active';
  end if;
  insert into compare_v2.fixture_result_capture_control_events(event_type, provenance)
  values ('DISABLED', p_provenance) returning * into v_event;
  return query select v_event.id, v_event.recorded_at;
end;
$$;

-- Schedule identity is only useful before kick-off.  A re-observation after
-- kick-off is deliberately raw-only: it cannot create false future knowledge.
create or replace function compare_v2.capture_fixture_schedule_from_current(p_fixture_id integer)
returns jsonb
language plpgsql security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_epoch timestamptz;
  v_fixture public.fixtures%rowtype;
  v_mode text;
  v_existing_mode text;
  v_prior boolean;
  v_capture record;
  v_payload jsonb;
begin
  v_epoch := compare_v2.fixture_schedule_capture_active_epoch();
  if v_epoch is null then return jsonb_build_object('capture_status','OFF'); end if;
  -- Serialize an entity before classifying LIVE/REPAIR; a concurrent kickoff
  -- correction cannot observe a half-written revision history.
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_schedule:'||p_fixture_id,0));
  select * into v_fixture from public.fixtures where id=p_fixture_id;
  if not found then raise exception using errcode='22023', message='compare_v2: schedule capture fixture missing after raw upsert'; end if;
  if v_fixture.date is null or v_fixture.league_id is null or v_fixture.season_id is null
     or v_fixture.home_team_id is null or v_fixture.away_team_id is null then
    return jsonb_build_object('capture_status','INCOMPLETE_RAW_PRESERVED','fixture_id',p_fixture_id);
  end if;
  if v_fixture.date <= clock_timestamp() then
    return jsonb_build_object('capture_status','POST_KICKOFF_RAW_PRESERVED','fixture_id',p_fixture_id);
  end if;
  v_payload := compare_v2.canonical_fixture_schedule_payload(v_fixture);
  select l.ingestion_mode into v_existing_mode
    from compare_v2.availability_ledger l
   where l.source_type='fixture_schedule' and l.source_entity_key='fixture:'||p_fixture_id
     and l.payload=v_payload
   order by l.id desc limit 1;
  if found then v_mode:=v_existing_mode;
  else
    select exists(select 1 from compare_v2.availability_ledger l where l.source_type='fixture_schedule' and l.source_entity_key='fixture:'||p_fixture_id) into v_prior;
    v_mode:=case when v_prior then 'REPAIR' else 'LIVE' end;
  end if;
  select * into v_capture from compare_v2.capture_live_availability_revision(
    'fixture_schedule','public.fixtures','fixture:'||p_fixture_id,'future_knowledge',
    v_fixture.date,'scheduled',v_payload,v_mode,null);
  return jsonb_build_object('capture_status','CAPTURED','fixture_id',p_fixture_id,
    'ingestion_mode',v_mode,'ledger_id',v_capture.ledger_id,'created',v_capture.created,
    'payload_hash',v_capture.payload_hash,'first_available_at',v_capture.first_available_at);
end;
$$;

-- Result capture is intentionally based only on the SportMonks score snapshot.
-- CURRENT/legacy current-state scores cannot be substituted for regulation-90.
create or replace function compare_v2.canonical_fixture_result_score_payload(
  p_fixture public.fixtures,
  p_scores jsonb
)
returns jsonb
language plpgsql immutable security invoker
set search_path = pg_catalog, compare_v2, pg_temp
as $$
declare
  v_ht_home integer; v_ht_away integer; v_ft_home integer; v_ft_away integer;
  v_count integer;
begin
  if p_fixture.status is distinct from 'FT' then
    raise exception using errcode='22023', message='compare_v2: fixture_result requires status FT';
  end if;
  if jsonb_typeof(p_scores) <> 'array' then
    raise exception using errcode='22023', message='compare_v2: fixture_result requires raw SportMonks scores array';
  end if;
  select count(*), max(case when lower(coalesce(x.participant,'home'))='home' then x.goals end), max(case when lower(coalesce(x.participant,'home'))='away' then x.goals end)
  into v_count,v_ht_home,v_ht_away
  from jsonb_to_recordset(p_scores) as x(description text, participant text, goals integer)
  where upper(x.description)='1ST_HALF' and lower(x.participant) in ('home','away') and x.goals is not null and x.goals>=0;
  if v_count <> 2 or v_ht_home is null or v_ht_away is null then
    raise exception using errcode='22023', message='compare_v2: fixture_result requires complete 1ST_HALF home/away scores';
  end if;
  select count(*), max(case when lower(coalesce(x.participant,'home'))='home' then x.goals end), max(case when lower(coalesce(x.participant,'home'))='away' then x.goals end)
  into v_count,v_ft_home,v_ft_away
  from jsonb_to_recordset(p_scores) as x(description text, participant text, goals integer)
  where upper(x.description)='2ND_HALF' and lower(x.participant) in ('home','away') and x.goals is not null and x.goals>=0;
  if v_count <> 2 or v_ft_home is null or v_ft_away is null then
    raise exception using errcode='22023', message='compare_v2: fixture_result requires complete cumulative 2ND_HALF home/away scores';
  end if;
  if v_ht_home>v_ft_home or v_ht_away>v_ft_away then
    raise exception using errcode='22023', message='compare_v2: fixture_result HT must not exceed regulation-90 FT';
  end if;
  return jsonb_build_object(
    'fixture_id',p_fixture.id,'league_id',p_fixture.league_id,'season_id',p_fixture.season_id,
    'home_team_id',p_fixture.home_team_id,'away_team_id',p_fixture.away_team_id,
    'kickoff_at',p_fixture.date,'status','FT','ht_home',v_ht_home,'ht_away',v_ht_away,
    'ft_90_home',v_ft_home,'ft_90_away',v_ft_away,
    'score_semantics','REGULATION_90_FROM_2ND_HALF','score_snapshot_contract_version','1'
  );
end;
$$;

create or replace function compare_v2.capture_fixture_result_from_score_snapshot(p_fixture_id integer, p_scores jsonb)
returns jsonb
language plpgsql security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_epoch timestamptz; v_fixture public.fixtures%rowtype; v_payload jsonb;
  v_existing_mode text; v_prior boolean; v_mode text; v_capture record;
begin
  v_epoch:=compare_v2.fixture_result_capture_active_epoch();
  if v_epoch is null then return jsonb_build_object('capture_status','OFF'); end if;
  -- Same entity-level serialization for retry/correction classification.
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_result:'||p_fixture_id,0));
  select * into v_fixture from public.fixtures where id=p_fixture_id;
  if not found then raise exception using errcode='22023', message='compare_v2: result capture fixture missing after raw upsert'; end if;
  if v_fixture.status is distinct from 'FT' then return jsonb_build_object('capture_status','NON_FT_RAW_PRESERVED','fixture_id',p_fixture_id); end if;
  if v_fixture.date is null or v_fixture.date>clock_timestamp() then return jsonb_build_object('capture_status','TEMPORALLY_INELIGIBLE_RAW_PRESERVED','fixture_id',p_fixture_id); end if;
  begin
    v_payload:=compare_v2.canonical_fixture_result_score_payload(v_fixture,p_scores);
  exception when sqlstate '22023' then
    return jsonb_build_object('capture_status','SCORE_SEMANTICS_INCOMPLETE_RAW_PRESERVED','fixture_id',p_fixture_id);
  end;
  select l.ingestion_mode into v_existing_mode from compare_v2.availability_ledger l
   where l.source_type='fixture_result' and l.source_entity_key='fixture:'||p_fixture_id and l.payload=v_payload
   order by l.id desc limit 1;
  if found then v_mode:=v_existing_mode; else
    select exists(select 1 from compare_v2.availability_ledger l where l.source_type='fixture_result' and l.source_entity_key='fixture:'||p_fixture_id) into v_prior;
    v_mode:=case when v_prior then 'REPAIR' when v_fixture.date>=v_epoch then 'LIVE' else 'BACKFILL' end;
  end if;
  select * into v_capture from compare_v2.capture_live_availability_revision(
    'fixture_result','public.fixtures','fixture:'||p_fixture_id,'observed_event',v_fixture.date,'lower_bound',v_payload,v_mode,null);
  return jsonb_build_object('capture_status','CAPTURED','fixture_id',p_fixture_id,'ingestion_mode',v_mode,
    'ledger_id',v_capture.ledger_id,'created',v_capture.created,'payload_hash',v_capture.payload_hash,'first_available_at',v_capture.first_available_at);
end;
$$;

-- Phase 7.4's result shape used legacy score_home/score_away.  The only
-- certified Phase 7.6 shape is the frozen HT + regulation-90 contract below;
-- statistics and schedule validation are otherwise preserved verbatim.
create or replace function compare_v2.availability_ledger_validate()
returns trigger language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_fixture_id text; v_epoch timestamptz; v_provider_first_available_at timestamptz;
begin
  v_provider_first_available_at:=new.first_available_at;
  new.ingested_at:=clock_timestamp();
  perform compare_v2.assert_source_allowed(new.source_relation);
  if new.payload_hash<>compare_v2.canonical_jsonb_sha256(new.payload) then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid canonical payload_hash'; end if;
  select started_at into v_epoch from compare_v2.availability_ledger_epoch where singleton;
  if new.source_quality_state='certified' then
    if new.availability_certification_basis<>'live_system_observation' then raise exception using errcode='22023',message='compare_v2.availability_ledger: certified revisions currently require live_system_observation'; end if;
    new.provider_first_available_at:=v_provider_first_available_at; new.first_available_at:=new.ingested_at; new.valid_from:=new.ingested_at;
    if new.first_available_at<v_epoch then raise exception using errcode='22023',message='compare_v2.availability_ledger: live certification requires ledger epoch'; end if;
    if new.source_receipt_hash is not null or new.attestation_type is not null or new.attestation_reference is not null or new.attestation_verifier is not null then raise exception using errcode='22023',message='compare_v2.availability_ledger: live certification cannot be supplied as external attestation'; end if;
  elsif new.availability_certification_basis='externally_attested_archive' then
    if new.source_quality_state<>'research_only' or new.attestation_type is null or new.attestation_reference is null or new.attestation_verifier is null then raise exception using errcode='22023',message='compare_v2.availability_ledger: unattested archive must remain research_only with declared attestation metadata'; end if;
  elsif new.availability_certification_basis='historical_backfill_unverified' then
    if new.source_quality_state<>'research_only' then raise exception using errcode='22023',message='compare_v2.availability_ledger: historical backfill must be research_only'; end if;
  elsif new.source_quality_state<>'rejected' then raise exception using errcode='22023',message='compare_v2.availability_ledger: non-certified data must be explicit historical_backfill_unverified'; end if;
  if not(new.payload?'fixture_id') or coalesce(new.payload->>'fixture_id','') !~ '^[0-9]+$' then raise exception using errcode='22023',message='compare_v2.availability_ledger: payload.fixture_id must be a non-negative integer'; end if;
  v_fixture_id:=new.payload->>'fixture_id';
  if new.source_entity_key<>'fixture:'||v_fixture_id then raise exception using errcode='22023',message='compare_v2.availability_ledger: source_entity_key must match payload.fixture_id'; end if;
  if new.source_type='fixture_schedule' then
    if new.source_relation<>'public.fixtures' or new.temporal_kind<>'future_knowledge' or not(new.payload ?& array['league_id','season_id','home_team_id','away_team_id','kickoff_at']) or (new.payload->>'kickoff_at')::timestamptz<>new.event_time then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid fixture_schedule source contract'; end if;
  elsif new.source_type='fixture_result' then
    if new.source_relation<>'public.fixtures' or new.temporal_kind<>'observed_event'
      or not(new.payload ?& array['league_id','season_id','home_team_id','away_team_id','kickoff_at','status','score_semantics'])
      or new.payload->>'status'<>'FT' or new.event_time<(new.payload->>'kickoff_at')::timestamptz then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid fixture_result source contract'; end if;
    if new.payload ? 'score_snapshot_contract_version' then
      if not(new.payload ?& array['ht_home','ht_away','ft_90_home','ft_90_away'])
        or new.payload->>'score_semantics'<>'REGULATION_90_FROM_2ND_HALF' or new.payload->>'score_snapshot_contract_version'<>'1'
        or coalesce(new.payload->>'ht_home','') !~ '^[0-9]+$' or coalesce(new.payload->>'ht_away','') !~ '^[0-9]+$'
        or coalesce(new.payload->>'ft_90_home','') !~ '^[0-9]+$' or coalesce(new.payload->>'ft_90_away','') !~ '^[0-9]+$'
        or (new.payload->>'ht_home')::integer>(new.payload->>'ft_90_home')::integer
        or (new.payload->>'ht_away')::integer>(new.payload->>'ft_90_away')::integer then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid fixture_result score snapshot contract'; end if;
    elsif not(new.payload ?& array['score_home','score_away'])
      or coalesce(new.payload->>'score_home','') !~ '^[0-9]+$'
      or coalesce(new.payload->>'score_away','') !~ '^[0-9]+$' then
      raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid legacy fixture_result source contract';
    end if;
  else
    if new.source_relation<>'public.match_statistics' or new.temporal_kind<>'observed_event'
      or not(new.payload ?& array['league_id','season_id','home_team_id','away_team_id','kickoff_at','status','metric_schema_version','ingestion_mode','statistics','coverage'])
      or jsonb_typeof(new.payload->'statistics')<>'object' or jsonb_typeof(new.payload->'coverage')<>'object'
      or new.payload->>'metric_schema_version'<>'1.0.0' or new.payload->>'ingestion_mode'<>new.ingestion_mode
      or new.event_time<(new.payload->>'kickoff_at')::timestamptz then raise exception using errcode='22023',message='compare_v2.availability_ledger: invalid fixture_statistics_ft source contract'; end if;
  end if;
  return new;
end;
$$;

-- Availability cutoff is created before source selection.  The attempt and its
-- source-set binding are separately immutable so incomplete attempts remain
-- auditable rather than being overwritten by a later retry.
create table compare_v2.forecast_inference_attempts (
  attempt_id uuid primary key default extensions.gen_random_uuid(),
  fixture_id integer not null references public.fixtures(id) on delete restrict,
  availability_cutoff_at timestamptz not null default clock_timestamp(),
  frozen_schedule_ledger_id bigint references compare_v2.availability_ledger(id) on delete restrict,
  deployment_manifest_hash text not null check(deployment_manifest_hash ~ '^[0-9a-f]{64}$'),
  contract_registry_hash text not null check(contract_registry_hash ~ '^[0-9a-f]{64}$'),
  universe_version text not null check(length(btrim(universe_version))>0),
  availability_status text not null check(availability_status in ('AVAILABILITY_CERTIFIED','SPORTS_TIME_ONLY','AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION')),
  reason_codes jsonb not null default '[]'::jsonb check(jsonb_typeof(reason_codes)='array'),
  created_at timestamptz not null default clock_timestamp()
);
create unique index forecast_inference_attempts_fixture_cutoff_idx on compare_v2.forecast_inference_attempts(fixture_id,availability_cutoff_at,attempt_id);
create table compare_v2.forecast_inference_attempt_source_sets (
  attempt_id uuid primary key references compare_v2.forecast_inference_attempts(attempt_id) on delete restrict,
  source_revision_set_hash text not null references compare_v2.availability_source_sets(source_revision_set_hash) on delete restrict,
  feature_snapshot_id text not null check(length(btrim(feature_snapshot_id))>0),
  created_at timestamptz not null default clock_timestamp()
);

create or replace function compare_v2.begin_forecast_inference_attempt(
  p_fixture_id integer, p_deployment_manifest_hash text, p_contract_registry_hash text, p_universe_version text
)
returns compare_v2.forecast_inference_attempts
language plpgsql security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare v_cutoff timestamptz:=clock_timestamp(); v_schedule compare_v2.availability_ledger%rowtype; v_attempt compare_v2.forecast_inference_attempts%rowtype;
begin
  select * into v_schedule from compare_v2.availability_revision_as_of('fixture_schedule','fixture:'||p_fixture_id,v_cutoff);
  insert into compare_v2.forecast_inference_attempts(fixture_id,availability_cutoff_at,frozen_schedule_ledger_id,deployment_manifest_hash,contract_registry_hash,universe_version,availability_status,reason_codes)
  values(p_fixture_id,v_cutoff,v_schedule.id,p_deployment_manifest_hash,p_contract_registry_hash,p_universe_version,
    case when v_schedule.id is null then 'AVAILABILITY_INCOMPLETE' else 'AVAILABILITY_CERTIFIED' end,
    case when v_schedule.id is null then jsonb_build_array('TARGET_SCHEDULE_NOT_CERTIFIED_AS_OF_CUTOFF') else '[]'::jsonb end)
  returning * into v_attempt;
  return v_attempt;
end;
$$;

create or replace function compare_v2.bind_forecast_inference_attempt_source_set(
  p_attempt_id uuid, p_source_revision_set_hash text, p_feature_snapshot_id text
)
returns void
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_attempt compare_v2.forecast_inference_attempts%rowtype; v_gate jsonb;
begin
  select * into v_attempt from compare_v2.forecast_inference_attempts where attempt_id=p_attempt_id for key share;
  if not found then raise exception using errcode='22023', message='compare_v2: inference attempt not found'; end if;
  if v_attempt.frozen_schedule_ledger_id is null or not exists (
    select 1 from compare_v2.availability_source_set_members
    where source_revision_set_hash=p_source_revision_set_hash and ledger_id=v_attempt.frozen_schedule_ledger_id
  ) then
    raise exception using errcode='22023', message='compare_v2: inference attempt source set must include its frozen schedule revision';
  end if;
  v_gate:=compare_v2.evaluate_availability_gate(p_source_revision_set_hash,v_attempt.availability_cutoff_at);
  if v_gate->>'status' <> 'AVAILABILITY_CERTIFIED' then raise exception using errcode='22023', message='compare_v2: inference attempt source set fails cutoff availability gate'; end if;
  insert into compare_v2.forecast_inference_attempt_source_sets(attempt_id,source_revision_set_hash,feature_snapshot_id)
  values(p_attempt_id,p_source_revision_set_hash,p_feature_snapshot_id);
end;
$$;

alter table compare_v2.forecast_emissions
  add column if not exists attempt_id uuid references compare_v2.forecast_inference_attempts(attempt_id) on delete restrict,
  add column if not exists availability_cutoff_at timestamptz;
create unique index if not exists forecast_emissions_attempt_id_unique on compare_v2.forecast_emissions(attempt_id) where attempt_id is not null;

create or replace function compare_v2.complete_forecast_inference_attempt(
  p_attempt_id uuid, p_selector_status_summary jsonb default '{}'::jsonb, p_availability_notes jsonb default '[]'::jsonb
)
returns uuid
language plpgsql security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare v_attempt compare_v2.forecast_inference_attempts%rowtype; v_source compare_v2.forecast_inference_attempt_source_sets%rowtype; v_emission uuid;
begin
  select * into v_attempt from compare_v2.forecast_inference_attempts where attempt_id=p_attempt_id;
  if not found then raise exception using errcode='22023', message='compare_v2: inference attempt not found'; end if;
  select * into v_source from compare_v2.forecast_inference_attempt_source_sets where attempt_id=p_attempt_id;
  if not found then raise exception using errcode='22023', message='compare_v2: inference attempt has no source-set binding'; end if;
  insert into compare_v2.forecast_emissions(fixture_id,attempt_id,availability_cutoff_at,feature_snapshot_id,source_revision_set_hash,deployment_manifest_hash,contract_registry_hash,universe_version,availability_status,selector_status_summary,availability_notes)
  values(v_attempt.fixture_id,v_attempt.attempt_id,v_attempt.availability_cutoff_at,v_source.feature_snapshot_id,v_source.source_revision_set_hash,v_attempt.deployment_manifest_hash,v_attempt.contract_registry_hash,v_attempt.universe_version,'AVAILABILITY_CERTIFIED',p_selector_status_summary,p_availability_notes)
  returning emission_id into v_emission;
  insert into compare_v2.forecast_emission_events(emission_id,event_type) values(v_emission,'created');
  return v_emission;
end;
$$;

-- The new path freezes the schedule revision and cutoff.  Legacy calls remain
-- unchanged and retain their prior validation semantics.
create or replace function compare_v2.validate_forecast_emission()
returns trigger language plpgsql security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare v_kickoff timestamptz; v_gate jsonb; v_attempt compare_v2.forecast_inference_attempts%rowtype; v_source compare_v2.forecast_inference_attempt_source_sets%rowtype;
begin
  new.forecast_emitted_at:=clock_timestamp(); new.created_at:=new.forecast_emitted_at;
  if new.attempt_id is not null then
    select * into v_attempt from compare_v2.forecast_inference_attempts where attempt_id=new.attempt_id;
    select * into v_source from compare_v2.forecast_inference_attempt_source_sets where attempt_id=new.attempt_id;
    if not found or new.availability_cutoff_at is distinct from v_attempt.availability_cutoff_at or new.fixture_id<>v_attempt.fixture_id or new.source_revision_set_hash<>v_source.source_revision_set_hash or new.feature_snapshot_id<>v_source.feature_snapshot_id then
      raise exception using errcode='22023', message='compare_v2: emission must exactly reference immutable inference attempt';
    end if;
    select (payload->>'kickoff_at')::timestamptz into v_kickoff from compare_v2.availability_ledger where id=v_attempt.frozen_schedule_ledger_id;
    if v_kickoff is null or not (v_attempt.availability_cutoff_at<=new.forecast_emitted_at and new.forecast_emitted_at<v_kickoff) then raise exception using errcode='22023', message='compare_v2: attempt cutoff/emission violates frozen schedule'; end if;
    v_gate:=compare_v2.evaluate_availability_gate(new.source_revision_set_hash,v_attempt.availability_cutoff_at);
    if new.availability_status<>'AVAILABILITY_CERTIFIED' or v_gate->>'status'<>'AVAILABILITY_CERTIFIED' then raise exception using errcode='22023', message='compare_v2: attempt emission fails cutoff availability gate'; end if;
    return new;
  end if;
  select date into v_kickoff from public.fixtures where id=new.fixture_id;
  if v_kickoff is null or new.forecast_emitted_at>=v_kickoff then raise exception using errcode='22023', message='compare_v2: forecast emission must be persisted before kickoff'; end if;
  if new.availability_status='AVAILABILITY_CERTIFIED' then
    if new.source_revision_set_hash is null then raise exception using errcode='22023', message='compare_v2: certified emission requires source revision set'; end if;
    v_gate:=compare_v2.evaluate_availability_gate(new.source_revision_set_hash,new.forecast_emitted_at);
    if v_gate->>'status'<>'AVAILABILITY_CERTIFIED' then raise exception using errcode='22023', message='compare_v2: certified emission fails availability gate'; end if;
  end if;
  return new;
end;
$$;

-- The trigger path is the common DB authority for every public.fixtures writer.
-- It is inert until a distinct schedule activation event is recorded.
create or replace function compare_v2.capture_fixture_schedule_after_raw_write()
returns trigger
language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
begin
  perform compare_v2.capture_fixture_schedule_from_current(new.id);
  return new;
end;
$$;

-- Preserve the existing public writer signature. score_snapshot is accepted as
-- optional JSON only for the future result-capture path; it never changes the
-- current-state fixture projection.
create or replace function public.upsert_fixtures_batch(p_rows jsonb)
returns integer language plpgsql
set search_path = public, compare_v2, pg_temp
as $$
declare v_count integer; v_fixture_id integer; v_scores jsonb;
begin
  with src as (
    select * from jsonb_to_recordset(p_rows) as x(
      id integer,league_id integer,season_id integer,home_team_id integer,away_team_id integer,status text,round text,
      score_home integer,score_away integer,ht_home integer,ht_away integer,date timestamptz,referee_id integer,type_id integer,name_round text,score_snapshot jsonb
    )
  ), upserted as (
    insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,status,round,score_home,score_away,ht_home,ht_away,date,referee_id,type_id,name_round)
    select id,league_id,season_id,home_team_id,away_team_id,status,round,score_home,score_away,ht_home,ht_away,date,referee_id,type_id,name_round from src where id is not null
    on conflict(id) do update set league_id=excluded.league_id,season_id=excluded.season_id,home_team_id=excluded.home_team_id,away_team_id=excluded.away_team_id,status=excluded.status,round=excluded.round,score_home=excluded.score_home,score_away=excluded.score_away,ht_home=excluded.ht_home,ht_away=excluded.ht_away,date=excluded.date,referee_id=excluded.referee_id,type_id=excluded.type_id,name_round=excluded.name_round
    returning id
  ) select count(*) into v_count from upserted;
  -- Current callers omit score_snapshot, so this is a no-op today. A future
  -- raw-score propagation can use the existing RPC signature without moving
  -- canonicalisation, hashing, or timestamps out of PostgreSQL.
  for v_fixture_id in select (x->>'id')::integer from jsonb_array_elements(coalesce(p_rows,'[]'::jsonb)) x where coalesce(x->>'id','')~'^[0-9]+$' loop
    select x->'score_snapshot' into v_scores from jsonb_array_elements(coalesce(p_rows,'[]'::jsonb)) x where (x->>'id')::integer=v_fixture_id limit 1;
    if v_scores is not null then perform compare_v2.capture_fixture_result_from_score_snapshot(v_fixture_id,v_scores); end if;
  end loop;
  return coalesce(v_count,0);
end;
$$;

-- Existing sync_fixture_complete callers do not carry a raw score snapshot.
-- This helper and the overload below let a later n8n change opt in without
-- altering the six-argument RPC that is already live.
create or replace function compare_v2.capture_schedule_result_after_fixture_sync(p_fixture_id integer, p_fixture_payload jsonb)
returns jsonb language plpgsql security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_schedule jsonb; v_result jsonb;
begin
  v_schedule:=compare_v2.capture_fixture_schedule_from_current(p_fixture_id);
  if p_fixture_payload ? 'score_snapshot' then v_result:=compare_v2.capture_fixture_result_from_score_snapshot(p_fixture_id,p_fixture_payload->'score_snapshot');
  else v_result:=jsonb_build_object('capture_status','SCORE_SNAPSHOT_NOT_PROPAGATED_RAW_PRESERVED'); end if;
  return jsonb_build_object('schedule',v_schedule,'result',v_result);
end;
$$;

-- New public signatures are created under the repository's dedicated owner;
-- the DB-level function-creator guard rejects postgres-owned additions.
set local role winai_function_owner;
create or replace function public.sync_fixture_complete(
  p_fixture jsonb, p_events jsonb, p_match_statistics jsonb, p_lineups jsonb,
  p_player_stats jsonb, p_workflow_name text, p_score_snapshot jsonb
)
returns jsonb
language plpgsql
set search_path = public, compare_v2, pg_temp
as $$
declare v_result jsonb; v_capture jsonb;
begin
  v_result := public.sync_fixture_complete(p_fixture,p_events,p_match_statistics,p_lineups,p_player_stats,p_workflow_name);
  v_capture := compare_v2.capture_schedule_result_after_fixture_sync(
    (p_fixture->>'id')::integer,jsonb_build_object('score_snapshot',p_score_snapshot)
  );
  return v_result || jsonb_build_object('availability_capture',v_capture);
end;
$$;
reset role;

create trigger trg_fixture_schedule_capture_control_events_immutable_update before update on compare_v2.fixture_schedule_capture_control_events for each row execute function compare_v2.reject_mutation();
create trigger trg_fixture_schedule_capture_control_events_immutable_delete before delete on compare_v2.fixture_schedule_capture_control_events for each row execute function compare_v2.reject_mutation();
create trigger trg_fixture_result_capture_control_events_immutable_update before update on compare_v2.fixture_result_capture_control_events for each row execute function compare_v2.reject_mutation();
create trigger trg_fixture_result_capture_control_events_immutable_delete before delete on compare_v2.fixture_result_capture_control_events for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_inference_attempts_immutable_update before update on compare_v2.forecast_inference_attempts for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_inference_attempts_immutable_delete before delete on compare_v2.forecast_inference_attempts for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_inference_attempt_source_sets_immutable_update before update on compare_v2.forecast_inference_attempt_source_sets for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_inference_attempt_source_sets_immutable_delete before delete on compare_v2.forecast_inference_attempt_source_sets for each row execute function compare_v2.reject_mutation();
drop trigger if exists trg_compare_v2_capture_fixture_schedule_after_raw_write on public.fixtures;
create trigger trg_compare_v2_capture_fixture_schedule_after_raw_write
  after insert or update of league_id,season_id,home_team_id,away_team_id,date on public.fixtures
  for each row execute function compare_v2.capture_fixture_schedule_after_raw_write();

revoke all on table compare_v2.fixture_schedule_capture_control_events,compare_v2.fixture_result_capture_control_events,compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets from public,anon,authenticated;
grant select,insert on table compare_v2.fixture_schedule_capture_control_events,compare_v2.fixture_result_capture_control_events,compare_v2.forecast_inference_attempts,compare_v2.forecast_inference_attempt_source_sets to service_role;
alter table compare_v2.fixture_schedule_capture_control_events enable row level security;
alter table compare_v2.fixture_result_capture_control_events enable row level security;
alter table compare_v2.forecast_inference_attempts enable row level security;
alter table compare_v2.forecast_inference_attempt_source_sets enable row level security;

revoke all on function compare_v2.capture_control_active_epoch(text),compare_v2.fixture_schedule_capture_active_epoch(),compare_v2.fixture_result_capture_active_epoch(),compare_v2.activate_fixture_schedule_capture(jsonb),compare_v2.activate_fixture_result_capture(jsonb),compare_v2.disable_fixture_schedule_capture(jsonb),compare_v2.disable_fixture_result_capture(jsonb),compare_v2.capture_fixture_schedule_from_current(integer),compare_v2.capture_fixture_schedule_after_raw_write(),compare_v2.canonical_fixture_result_score_payload(public.fixtures,jsonb),compare_v2.capture_fixture_result_from_score_snapshot(integer,jsonb),compare_v2.begin_forecast_inference_attempt(integer,text,text,text),compare_v2.bind_forecast_inference_attempt_source_set(uuid,text,text),compare_v2.complete_forecast_inference_attempt(uuid,jsonb,jsonb),compare_v2.capture_schedule_result_after_fixture_sync(integer,jsonb) from public,anon,authenticated;
grant execute on function compare_v2.capture_fixture_schedule_from_current(integer),compare_v2.capture_fixture_result_from_score_snapshot(integer,jsonb),compare_v2.begin_forecast_inference_attempt(integer,text,text,text),compare_v2.bind_forecast_inference_attempt_source_set(uuid,text,text),compare_v2.complete_forecast_inference_attempt(uuid,jsonb,jsonb),compare_v2.capture_schedule_result_after_fixture_sync(integer,jsonb),public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text,jsonb) to postgres,service_role;
revoke all on function public.upsert_fixtures_batch(jsonb) from public,anon,authenticated;
grant execute on function public.upsert_fixtures_batch(jsonb) to postgres,service_role;

commit;
