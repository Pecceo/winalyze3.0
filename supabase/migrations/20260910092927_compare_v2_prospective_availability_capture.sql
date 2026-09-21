begin;

-- Phase 7.4: append-only prospective availability capture.  This migration
-- deliberately contains no historical bootstrap.  A record observed now may
-- be certified for a forecast emitted now or later, never for a past forecast.
set local lock_timeout = '5s';
set local statement_timeout = '120s';

alter table compare_v2.availability_ledger
  add column if not exists ingestion_mode text not null default 'LIVE'
    check (ingestion_mode in ('LIVE','BACKFILL','REPAIR')),
  add column if not exists event_time_basis text not null default 'unknown'
    check (event_time_basis in ('exact','lower_bound','scheduled','unknown')),
  add column if not exists provider_observed_at timestamptz;

alter table compare_v2.availability_ledger
  drop constraint if exists availability_ledger_source_type_check;
alter table compare_v2.availability_ledger
  add constraint availability_ledger_source_type_check
  check (source_type in ('fixture_schedule','fixture_result','fixture_statistics_ft'));

-- Canonical numeric JSON makes 1, 1.0 and 1.00 a single semantic revision.
create or replace function compare_v2.canonical_nullable_numeric(p_value jsonb)
returns jsonb
language plpgsql
immutable
security invoker
set search_path = pg_catalog, compare_v2, pg_temp
as $$
begin
  if p_value is null or jsonb_typeof(p_value) = 'null' then
    return 'null'::jsonb;
  end if;
  if jsonb_typeof(p_value) <> 'number' then
    raise exception using errcode = '22023',
      message = 'compare_v2: statistic values must be JSON numbers or null';
  end if;
  return to_jsonb(trim_scale((p_value #>> '{}')::numeric));
end;
$$;

create or replace function compare_v2.canonical_fixture_schedule_payload(p_fixture public.fixtures)
returns jsonb
language sql
stable
security invoker
set search_path = pg_catalog, compare_v2, public, pg_temp
as $$
  select jsonb_build_object(
    'fixture_id', p_fixture.id,
    'league_id', p_fixture.league_id,
    'season_id', p_fixture.season_id,
    'home_team_id', p_fixture.home_team_id,
    'away_team_id', p_fixture.away_team_id,
    'kickoff_at', p_fixture.date
  );
$$;

create or replace function compare_v2.canonical_fixture_result_payload(
  p_fixture public.fixtures,
  p_score_semantics text
)
returns jsonb
language plpgsql
stable
security invoker
set search_path = pg_catalog, compare_v2, public, pg_temp
as $$
begin
  if p_fixture.status is distinct from 'FT'
     or p_fixture.score_home is null
     or p_fixture.score_away is null
     or coalesce(nullif(btrim(p_score_semantics), ''), '') = '' then
    raise exception using errcode = '22023',
      message = 'compare_v2: fixture_result requires FT scores and score semantics';
  end if;
  return jsonb_build_object(
    'fixture_id', p_fixture.id,
    'league_id', p_fixture.league_id,
    'season_id', p_fixture.season_id,
    'home_team_id', p_fixture.home_team_id,
    'away_team_id', p_fixture.away_team_id,
    'kickoff_at', p_fixture.date,
    'status', p_fixture.status,
    'score_home', p_fixture.score_home,
    'score_away', p_fixture.score_away,
    'score_semantics', p_score_semantics
  );
end;
$$;

-- public.match_statistics is fixture-grain with home/away values in the same
-- row.  The natural V2 revision identity is therefore fixture-grain, not a
-- fabricated team row or a field-by-field ledger explosion.
create or replace function compare_v2.canonical_fixture_statistics_payload(
  p_fixture public.fixtures,
  p_statistics jsonb,
  p_ingestion_mode text
)
returns jsonb
language plpgsql
immutable
security invoker
set search_path = pg_catalog, compare_v2, pg_temp
as $$
declare
  v_mode text := upper(coalesce(nullif(btrim(p_ingestion_mode), ''), ''));
  v_statistics jsonb;
begin
  if jsonb_typeof(p_statistics) <> 'object'
     or coalesce(p_statistics ->> 'fixture_id', '') !~ '^[0-9]+$'
     or (p_statistics ->> 'fixture_id')::bigint <> p_fixture.id then
    raise exception using errcode = '22023',
      message = 'compare_v2: match_statistics fixture_id must match fixture';
  end if;
  if v_mode not in ('LIVE','BACKFILL','REPAIR') then
    raise exception using errcode = '22023',
      message = 'compare_v2: invalid ingestion_mode';
  end if;
  v_statistics := jsonb_build_object(
    'shots_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'shots_home'),
    'shots_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'shots_away'),
    'shots_on_target_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'shots_on_target_home'),
    'shots_on_target_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'shots_on_target_away'),
    'corners_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'corners_home'),
    'corners_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'corners_away'),
    'fouls_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'fouls_home'),
    'fouls_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'fouls_away'),
    'yellow_cards_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'yellow_cards_home'),
    'yellow_cards_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'yellow_cards_away'),
    'red_cards_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'red_cards_home'),
    'red_cards_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'red_cards_away'),
    'possession_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'possession_home'),
    'possession_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'possession_away'),
    'saves_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'saves_home'),
    'saves_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'saves_away'),
    'tackles_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'tackles_home'),
    'tackles_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'tackles_away'),
    'offsides_home', compare_v2.canonical_nullable_numeric(p_statistics -> 'offsides_home'),
    'offsides_away', compare_v2.canonical_nullable_numeric(p_statistics -> 'offsides_away')
  );
  return jsonb_build_object(
    'fixture_id', p_fixture.id,
    'league_id', p_fixture.league_id,
    'season_id', p_fixture.season_id,
    'home_team_id', p_fixture.home_team_id,
    'away_team_id', p_fixture.away_team_id,
    'kickoff_at', p_fixture.date,
    'status', p_fixture.status,
    'metric_schema_version', '1.0.0',
    'ingestion_mode', v_mode,
    'statistics', v_statistics,
    'coverage', jsonb_build_object(
      'shots', (v_statistics ->> 'shots_home') <> 'null' and (v_statistics ->> 'shots_away') <> 'null',
      'sot', (v_statistics ->> 'shots_on_target_home') <> 'null' and (v_statistics ->> 'shots_on_target_away') <> 'null',
      'corners', (v_statistics ->> 'corners_home') <> 'null' and (v_statistics ->> 'corners_away') <> 'null',
      'fouls', (v_statistics ->> 'fouls_home') <> 'null' and (v_statistics ->> 'fouls_away') <> 'null',
      'yellow_cards', (v_statistics ->> 'yellow_cards_home') <> 'null' and (v_statistics ->> 'yellow_cards_away') <> 'null',
      'red_cards', (v_statistics ->> 'red_cards_home') <> 'null' and (v_statistics ->> 'red_cards_away') <> 'null',
      'possession', (v_statistics ->> 'possession_home') <> 'null' and (v_statistics ->> 'possession_away') <> 'null',
      'saves', (v_statistics ->> 'saves_home') <> 'null' and (v_statistics ->> 'saves_away') <> 'null',
      'tackles', (v_statistics ->> 'tackles_home') <> 'null' and (v_statistics ->> 'tackles_away') <> 'null',
      'offsides', (v_statistics ->> 'offsides_home') <> 'null' and (v_statistics ->> 'offsides_away') <> 'null'
    )
  );
end;
$$;

-- Preserve existing Phase 1 validation while adding fixture-grain statistics
-- revisions and DB-owned supporting metadata.
create or replace function compare_v2.availability_ledger_validate()
returns trigger
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare
  v_fixture_id text;
  v_epoch timestamptz;
  v_provider_first_available_at timestamptz;
begin
  v_provider_first_available_at := new.first_available_at;
  new.ingested_at := clock_timestamp();
  perform compare_v2.assert_source_allowed(new.source_relation);
  if new.payload_hash <> compare_v2.canonical_jsonb_sha256(new.payload) then
    raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: invalid canonical payload_hash';
  end if;
  select started_at into v_epoch from compare_v2.availability_ledger_epoch where singleton;
  if new.source_quality_state = 'certified' then
    if new.availability_certification_basis <> 'live_system_observation' then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: certified revisions currently require live_system_observation';
    end if;
    new.provider_first_available_at := v_provider_first_available_at;
    new.first_available_at := new.ingested_at;
    new.valid_from := new.ingested_at;
    if new.first_available_at < v_epoch then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: live certification requires ledger epoch';
    end if;
    if new.source_receipt_hash is not null or new.attestation_type is not null
       or new.attestation_reference is not null or new.attestation_verifier is not null then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: live certification cannot be supplied as external attestation';
    end if;
  elsif new.availability_certification_basis = 'externally_attested_archive' then
    if new.source_quality_state <> 'research_only' or new.attestation_type is null
       or new.attestation_reference is null or new.attestation_verifier is null then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: unattested archive must remain research_only with declared attestation metadata';
    end if;
  elsif new.availability_certification_basis = 'historical_backfill_unverified' then
    if new.source_quality_state <> 'research_only' then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: historical backfill must be research_only';
    end if;
  elsif new.source_quality_state <> 'rejected' then
    raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: non-certified data must be explicit historical_backfill_unverified';
  end if;
  if not (new.payload ? 'fixture_id') or coalesce(new.payload ->> 'fixture_id', '') !~ '^[0-9]+$' then
    raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: payload.fixture_id must be a non-negative integer';
  end if;
  v_fixture_id := new.payload ->> 'fixture_id';
  if new.source_entity_key <> 'fixture:' || v_fixture_id then
    raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: source_entity_key must match payload.fixture_id';
  end if;
  if new.source_type = 'fixture_schedule' then
    if new.source_relation <> 'public.fixtures' or new.temporal_kind <> 'future_knowledge'
       or not (new.payload ?& array['league_id','season_id','home_team_id','away_team_id','kickoff_at'])
       or (new.payload ->> 'kickoff_at')::timestamptz <> new.event_time then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: invalid fixture_schedule source contract';
    end if;
  elsif new.source_type = 'fixture_result' then
    if new.source_relation <> 'public.fixtures' or new.temporal_kind <> 'observed_event'
       or not (new.payload ?& array['league_id','season_id','home_team_id','away_team_id','kickoff_at','status','score_home','score_away','score_semantics'])
       or coalesce(new.payload ->> 'score_home', '') !~ '^[0-9]+$'
       or coalesce(new.payload ->> 'score_away', '') !~ '^[0-9]+$'
       or new.event_time < (new.payload ->> 'kickoff_at')::timestamptz then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: invalid fixture_result source contract';
    end if;
  else
    if new.source_relation <> 'public.match_statistics' or new.temporal_kind <> 'observed_event'
       or not (new.payload ?& array['league_id','season_id','home_team_id','away_team_id','kickoff_at','status','metric_schema_version','ingestion_mode','statistics','coverage'])
       or jsonb_typeof(new.payload -> 'statistics') <> 'object'
       or jsonb_typeof(new.payload -> 'coverage') <> 'object'
       or new.payload ->> 'metric_schema_version' <> '1.0.0'
       or new.payload ->> 'ingestion_mode' <> new.ingestion_mode
       or new.event_time < (new.payload ->> 'kickoff_at')::timestamptz then
      raise exception using errcode = '22023', message = 'compare_v2.availability_ledger: invalid fixture_statistics_ft source contract';
    end if;
  end if;
  return new;
end;
$$;

-- Atomically capture one semantic source revision.  BACKFILL is a real live
-- observation at capture time, but cannot legalize emissions from before that
-- time; it remains distinguishable through immutable ingestion_mode metadata.
create or replace function compare_v2.capture_live_availability_revision(
  p_source_type text,
  p_source_relation text,
  p_source_entity_key text,
  p_temporal_kind text,
  p_event_time timestamptz,
  p_event_time_basis text,
  p_payload jsonb,
  p_ingestion_mode text default 'LIVE',
  p_provider_observed_at timestamptz default null
)
returns table(ledger_id bigint, created boolean, payload_hash text, first_available_at timestamptz)
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare
  v_hash text;
  v_mode text := upper(coalesce(nullif(btrim(p_ingestion_mode), ''), ''));
  v_id bigint;
  v_first timestamptz;
  v_created boolean := false;
begin
  if v_mode not in ('LIVE','BACKFILL','REPAIR') then
    raise exception using errcode = '22023', message = 'compare_v2: invalid ingestion_mode';
  end if;
  if p_event_time_basis not in ('exact','lower_bound','scheduled','unknown') then
    raise exception using errcode = '22023', message = 'compare_v2: invalid event_time_basis';
  end if;
  v_hash := compare_v2.canonical_jsonb_sha256(p_payload);
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:' || p_source_type || ':' || p_source_entity_key || ':' || v_hash, 0));
  insert into compare_v2.availability_ledger(
    source_type, source_relation, source_entity_key, source_revision_id,
    source_quality_state, availability_certification_basis,
    temporal_kind, event_time, event_time_basis, ingestion_mode,
    first_available_at, provider_observed_at, valid_from, payload, payload_hash
  ) values (
    p_source_type, p_source_relation, p_source_entity_key, v_hash,
    'certified', 'live_system_observation',
    p_temporal_kind, p_event_time, p_event_time_basis, v_mode,
    p_provider_observed_at, p_provider_observed_at, coalesce(p_provider_observed_at, clock_timestamp()), p_payload, v_hash
  ) on conflict (source_type, source_entity_key, source_revision_id) do nothing
  returning id, availability_ledger.first_available_at into v_id, v_first;
  if v_id is not null then
    v_created := true;
    insert into compare_v2.availability_revision_events(ledger_id,event_type,payload_hash)
      values (v_id,'submitted',v_hash), (v_id,'certified',v_hash);
  else
    select id, availability_ledger.first_available_at into v_id, v_first
    from compare_v2.availability_ledger
    where source_type = p_source_type and source_entity_key = p_source_entity_key and source_revision_id = v_hash;
  end if;
  return query select v_id, v_created, v_hash, v_first;
end;
$$;

create or replace function compare_v2.upsert_availability_fixture(p_fixture jsonb)
returns public.fixtures
language plpgsql
security invoker
set search_path = public, compare_v2, pg_temp
as $$
declare
  v_fixture public.fixtures%rowtype;
begin
  if jsonb_typeof(p_fixture) <> 'object' or coalesce(p_fixture ->> 'id', '') !~ '^[0-9]+$' then
    raise exception using errcode = '22023', message = 'compare_v2: fixture payload requires numeric id';
  end if;
  insert into public.fixtures(id,league_id,season_id,home_team_id,away_team_id,date,status,round,score_home,score_away,referee_id,ht_home,ht_away)
  select x.id,x.league_id,x.season_id,x.home_team_id,x.away_team_id,x.date,x.status,x.round,x.score_home,x.score_away,x.referee_id,x.ht_home,x.ht_away
  from jsonb_to_record(p_fixture) as x(
    id integer, league_id integer, season_id integer, home_team_id integer, away_team_id integer,
    date timestamptz, status text, round text, score_home integer, score_away integer, referee_id integer,
    ht_home integer, ht_away integer
  )
  on conflict (id) do update set
    league_id=excluded.league_id, season_id=excluded.season_id,
    home_team_id=excluded.home_team_id, away_team_id=excluded.away_team_id,
    date=excluded.date, status=excluded.status, round=excluded.round,
    score_home=excluded.score_home, score_away=excluded.score_away,
    referee_id=excluded.referee_id, ht_home=excluded.ht_home, ht_away=excluded.ht_away
  returning * into v_fixture;
  if v_fixture.date is null or v_fixture.league_id is null or v_fixture.season_id is null
     or v_fixture.home_team_id is null or v_fixture.away_team_id is null then
    raise exception using errcode = '22023', message = 'compare_v2: fixture availability payload lacks canonical context';
  end if;
  return v_fixture;
end;
$$;

-- The callable contract for future ingestion. It owns the V2-relevant mutable
-- fixture/statistics projection and its append-only source revisions in one
-- transaction. Events, lineups and player stats are intentionally excluded:
-- frozen Phase 7.2 feature schemas do not read them.
create or replace function compare_v2.capture_compare_v2_fixture_bundle(
  p_fixture jsonb,
  p_match_statistics jsonb default null,
  p_score_semantics text default null,
  p_result_event_time timestamptz default null,
  p_ingestion_mode text default 'LIVE',
  p_provider_observed_at timestamptz default null,
  p_capture_schedule boolean default true
)
returns jsonb
language plpgsql
security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_fixture public.fixtures%rowtype;
  v_schedule jsonb;
  v_result jsonb;
  v_stats jsonb;
  v_schedule_capture record;
  v_result_capture record;
  v_stats_capture record;
  v_stats_payload jsonb;
  v_mode text := upper(coalesce(nullif(btrim(p_ingestion_mode), ''), ''));
begin
  if v_mode not in ('LIVE','BACKFILL','REPAIR') then
    raise exception using errcode = '22023', message = 'compare_v2: invalid ingestion_mode';
  end if;
  v_fixture := compare_v2.upsert_availability_fixture(p_fixture);
  -- A schedule first observed after its kickoff is not future knowledge and
  -- must never be inserted as a misleading schedule revision. The schedule
  -- ingestion path captures it while the fixture is still upcoming.
  if p_capture_schedule and v_fixture.date > clock_timestamp() then
    select * into v_schedule_capture from compare_v2.capture_live_availability_revision(
      'fixture_schedule','public.fixtures','fixture:' || v_fixture.id,'future_knowledge',
      v_fixture.date,'scheduled',compare_v2.canonical_fixture_schedule_payload(v_fixture),v_mode,p_provider_observed_at
    );
    v_schedule := jsonb_build_object('ledger_id',v_schedule_capture.ledger_id,'created',v_schedule_capture.created,'payload_hash',v_schedule_capture.payload_hash,'first_available_at',v_schedule_capture.first_available_at);
  end if;
  if v_fixture.status = 'FT' and v_fixture.score_home is not null and v_fixture.score_away is not null then
    if p_result_event_time is null then
      raise exception using errcode = '22023', message = 'compare_v2: FT fixture capture requires result event_time';
    end if;
    select * into v_result_capture from compare_v2.capture_live_availability_revision(
      'fixture_result','public.fixtures','fixture:' || v_fixture.id,'observed_event',
      p_result_event_time,'lower_bound',compare_v2.canonical_fixture_result_payload(v_fixture,p_score_semantics),v_mode,p_provider_observed_at
    );
    v_result := jsonb_build_object('ledger_id',v_result_capture.ledger_id,'created',v_result_capture.created,'payload_hash',v_result_capture.payload_hash,'first_available_at',v_result_capture.first_available_at);
  end if;
  if p_match_statistics is not null and p_match_statistics <> '{}'::jsonb then
    if v_fixture.status <> 'FT' or p_result_event_time is null then
      raise exception using errcode = '22023', message = 'compare_v2: fixture_statistics_ft requires FT fixture and result event_time';
    end if;
    if coalesce(p_match_statistics ->> 'fixture_id', '') !~ '^[0-9]+$'
       or (p_match_statistics ->> 'fixture_id')::bigint <> v_fixture.id then
      raise exception using errcode = '22023', message = 'compare_v2: match_statistics fixture_id must match fixture';
    end if;
    delete from public.match_statistics where fixture_id = v_fixture.id;
    insert into public.match_statistics
      select * from jsonb_populate_record(null::public.match_statistics, p_match_statistics);
    v_stats_payload := compare_v2.canonical_fixture_statistics_payload(v_fixture,p_match_statistics,v_mode);
    select * into v_stats_capture from compare_v2.capture_live_availability_revision(
      'fixture_statistics_ft','public.match_statistics','fixture:' || v_fixture.id,'observed_event',
      p_result_event_time,'lower_bound',v_stats_payload,v_mode,p_provider_observed_at
    );
    v_stats := jsonb_build_object('ledger_id',v_stats_capture.ledger_id,'created',v_stats_capture.created,'payload_hash',v_stats_capture.payload_hash,'first_available_at',v_stats_capture.first_available_at);
  end if;
  return jsonb_strip_nulls(jsonb_build_object(
    'fixture_id',v_fixture.id,'ingestion_mode',v_mode,
    'schedule',v_schedule,'result',v_result,'statistics',v_stats
  ));
end;
$$;

create or replace function compare_v2.availability_revision_as_of(
  p_source_type text,
  p_source_entity_key text,
  p_forecast_emitted_at timestamptz
)
returns compare_v2.availability_ledger
language sql
stable
security invoker
set search_path = compare_v2, pg_temp
as $$
  select l
  from compare_v2.availability_ledger l
  where l.source_type = p_source_type
    and l.source_entity_key = p_source_entity_key
    and l.first_available_at <= p_forecast_emitted_at
    and compare_v2.availability_revision_is_certified(l.id,p_forecast_emitted_at)
  order by l.first_available_at desc, l.id desc
  limit 1;
$$;

create table compare_v2.availability_source_sets (
  source_revision_set_hash text primary key check(source_revision_set_hash ~ '^[0-9a-f]{64}$'),
  source_count integer not null check(source_count > 0),
  canonical_members jsonb not null check(jsonb_typeof(canonical_members) = 'array'),
  created_at timestamptz not null default clock_timestamp()
);
create table compare_v2.availability_source_set_members (
  source_revision_set_hash text not null references compare_v2.availability_source_sets(source_revision_set_hash) on delete restrict,
  ledger_id bigint not null references compare_v2.availability_ledger(id) on delete restrict,
  primary key(source_revision_set_hash,ledger_id)
);
create index availability_source_set_members_ledger_idx on compare_v2.availability_source_set_members(ledger_id);

create or replace function compare_v2.register_availability_source_set(p_ledger_ids bigint[])
returns text
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare
  v_members jsonb;
  v_hash text;
  v_count integer;
begin
  if p_ledger_ids is null or cardinality(p_ledger_ids) = 0 then
    raise exception using errcode = '22023', message = 'compare_v2: source set requires at least one ledger revision';
  end if;
  select jsonb_agg(jsonb_build_object(
      'ledger_id',l.id,'source_type',l.source_type,'source_entity_key',l.source_entity_key,
      'source_revision_id',l.source_revision_id,'payload_hash',l.payload_hash,
      'event_time',l.event_time,'first_available_at',l.first_available_at
    ) order by l.id), count(*)
  into v_members, v_count
  from compare_v2.availability_ledger l
  where l.id = any(p_ledger_ids);
  if v_count <> cardinality(array(select distinct unnest(p_ledger_ids))) then
    raise exception using errcode = '22023', message = 'compare_v2: source set contains unknown ledger revision';
  end if;
  v_hash := compare_v2.canonical_jsonb_sha256(v_members);
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:source_set:' || v_hash, 0));
  insert into compare_v2.availability_source_sets(source_revision_set_hash,source_count,canonical_members)
    values(v_hash,v_count,v_members)
  on conflict (source_revision_set_hash) do nothing;
  insert into compare_v2.availability_source_set_members(source_revision_set_hash,ledger_id)
    select v_hash, id from unnest(p_ledger_ids) id
  on conflict do nothing;
  return v_hash;
end;
$$;

create or replace function compare_v2.evaluate_availability_gate(
  p_source_revision_set_hash text,
  p_forecast_emitted_at timestamptz
)
returns jsonb
language sql
stable
security invoker
set search_path = compare_v2, pg_temp
as $$
  with members as (
    select l.*
    from compare_v2.availability_source_set_members m
    join compare_v2.availability_ledger l on l.id = m.ledger_id
    where m.source_revision_set_hash = p_source_revision_set_hash
  ), summary as (
    select count(*) as source_count,
      count(*) filter (where first_available_at > p_forecast_emitted_at) as late_sources,
      count(*) filter (where temporal_kind = 'observed_event' and event_time > first_available_at) as event_order_violations,
      count(*) filter (where not compare_v2.availability_revision_is_certified(id,p_forecast_emitted_at)) as uncertified_sources
    from members
  )
  select jsonb_build_object(
    'status', case
      when source_count = 0 then 'AVAILABILITY_INCOMPLETE'
      when late_sources > 0 or event_order_violations > 0 then 'AVAILABILITY_VIOLATION'
      when uncertified_sources > 0 then 'AVAILABILITY_INCOMPLETE'
      else 'AVAILABILITY_CERTIFIED'
    end,
    'source_count', source_count,
    'late_sources', late_sources,
    'event_order_violations', event_order_violations,
    'uncertified_sources', uncertified_sources,
    'forecast_emitted_at', p_forecast_emitted_at
  ) from summary;
$$;

create table compare_v2.forecast_emissions (
  emission_id uuid primary key default extensions.gen_random_uuid(),
  fixture_id integer not null references public.fixtures(id) on delete restrict,
  forecast_emitted_at timestamptz not null default clock_timestamp(),
  feature_snapshot_id text not null check(length(btrim(feature_snapshot_id)) > 0),
  source_revision_set_hash text references compare_v2.availability_source_sets(source_revision_set_hash) on delete restrict,
  deployment_manifest_hash text not null check(deployment_manifest_hash ~ '^[0-9a-f]{64}$'),
  contract_registry_hash text not null check(contract_registry_hash ~ '^[0-9a-f]{64}$'),
  universe_version text not null check(length(btrim(universe_version)) > 0),
  availability_status text not null check(availability_status in ('AVAILABILITY_CERTIFIED','SPORTS_TIME_ONLY','AVAILABILITY_INCOMPLETE','AVAILABILITY_VIOLATION')),
  selector_status_summary jsonb not null default '{}'::jsonb check(jsonb_typeof(selector_status_summary) = 'object'),
  availability_notes jsonb not null default '[]'::jsonb check(jsonb_typeof(availability_notes) = 'array'),
  created_at timestamptz not null default clock_timestamp()
);
create index forecast_emissions_fixture_time_idx on compare_v2.forecast_emissions(fixture_id,forecast_emitted_at desc,emission_id);

create table compare_v2.forecast_emission_events (
  id bigint generated always as identity primary key,
  emission_id uuid not null references compare_v2.forecast_emissions(emission_id) on delete restrict,
  event_type text not null check(event_type in ('created','invalidated')),
  recorded_at timestamptz not null default clock_timestamp(),
  reason text,
  unique(emission_id,event_type)
);

create table compare_v2.forecast_emission_feature_lineage (
  emission_id uuid not null references compare_v2.forecast_emissions(emission_id) on delete restrict,
  feature_key text not null check(length(btrim(feature_key)) > 0),
  source_revision_set_hash text not null references compare_v2.availability_source_sets(source_revision_set_hash) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  primary key(emission_id,feature_key)
);

create or replace function compare_v2.validate_forecast_emission()
returns trigger
language plpgsql
security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_kickoff timestamptz;
  v_gate jsonb;
begin
  new.forecast_emitted_at := clock_timestamp();
  new.created_at := new.forecast_emitted_at;
  select date into v_kickoff from public.fixtures where id = new.fixture_id;
  if v_kickoff is null or new.forecast_emitted_at >= v_kickoff then
    raise exception using errcode = '22023', message = 'compare_v2: forecast emission must be persisted before kickoff';
  end if;
  if new.availability_status = 'AVAILABILITY_CERTIFIED' then
    if new.source_revision_set_hash is null then
      raise exception using errcode = '22023', message = 'compare_v2: certified emission requires source revision set';
    end if;
    v_gate := compare_v2.evaluate_availability_gate(new.source_revision_set_hash,new.forecast_emitted_at);
    if v_gate ->> 'status' <> 'AVAILABILITY_CERTIFIED' then
      raise exception using errcode = '22023', message = 'compare_v2: certified emission fails availability gate';
    end if;
  end if;
  return new;
end;
$$;
create trigger trg_forecast_emissions_validate before insert on compare_v2.forecast_emissions
  for each row execute function compare_v2.validate_forecast_emission();

create or replace function compare_v2.validate_forecast_emission_event()
returns trigger
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_previous text;
begin
  perform pg_advisory_xact_lock(hashtextextended('compare_v2:emission:' || new.emission_id::text, 0));
  new.recorded_at := clock_timestamp();
  select event_type into v_previous from compare_v2.forecast_emission_events
   where emission_id = new.emission_id order by recorded_at desc,id desc limit 1;
  if v_previous is null and new.event_type <> 'created' then
    raise exception using errcode = '22023', message = 'compare_v2: emission lifecycle must begin created';
  end if;
  if v_previous = 'created' and new.event_type <> 'invalidated' then
    raise exception using errcode = '22023', message = 'compare_v2: created emission can only be invalidated';
  end if;
  if v_previous = 'invalidated' then
    raise exception using errcode = '22023', message = 'compare_v2: invalidated emission is terminal';
  end if;
  return new;
end;
$$;
create trigger trg_forecast_emission_events_validate before insert on compare_v2.forecast_emission_events
  for each row execute function compare_v2.validate_forecast_emission_event();

create or replace function compare_v2.create_forecast_emission(
  p_fixture_id integer,
  p_feature_snapshot_id text,
  p_source_revision_set_hash text,
  p_deployment_manifest_hash text,
  p_contract_registry_hash text,
  p_universe_version text,
  p_availability_status text,
  p_selector_status_summary jsonb default '{}'::jsonb,
  p_availability_notes jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare v_emission_id uuid;
begin
  insert into compare_v2.forecast_emissions(
    fixture_id,feature_snapshot_id,source_revision_set_hash,
    deployment_manifest_hash,contract_registry_hash,universe_version,
    availability_status,selector_status_summary,availability_notes
  ) values (
    p_fixture_id,p_feature_snapshot_id,p_source_revision_set_hash,
    p_deployment_manifest_hash,p_contract_registry_hash,p_universe_version,
    p_availability_status,p_selector_status_summary,p_availability_notes
  ) returning emission_id into v_emission_id;
  insert into compare_v2.forecast_emission_events(emission_id,event_type) values(v_emission_id,'created');
  return v_emission_id;
end;
$$;

create or replace function compare_v2.attach_forecast_emission_feature_lineage(
  p_emission_id uuid,
  p_feature_key text,
  p_source_revision_set_hash text
)
returns void
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
begin
  insert into compare_v2.forecast_emission_feature_lineage(emission_id,feature_key,source_revision_set_hash)
    values(p_emission_id,p_feature_key,p_source_revision_set_hash);
end;
$$;

create trigger trg_availability_source_sets_immutable_update before update on compare_v2.availability_source_sets
  for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_source_sets_immutable_delete before delete on compare_v2.availability_source_sets
  for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_source_set_members_immutable_update before update on compare_v2.availability_source_set_members
  for each row execute function compare_v2.reject_mutation();
create trigger trg_availability_source_set_members_immutable_delete before delete on compare_v2.availability_source_set_members
  for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_emissions_immutable_update before update on compare_v2.forecast_emissions
  for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_emissions_immutable_delete before delete on compare_v2.forecast_emissions
  for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_emission_events_immutable_update before update on compare_v2.forecast_emission_events
  for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_emission_events_immutable_delete before delete on compare_v2.forecast_emission_events
  for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_emission_feature_lineage_immutable_update before update on compare_v2.forecast_emission_feature_lineage
  for each row execute function compare_v2.reject_mutation();
create trigger trg_forecast_emission_feature_lineage_immutable_delete before delete on compare_v2.forecast_emission_feature_lineage
  for each row execute function compare_v2.reject_mutation();

-- Private-schema defense in depth. No client policy is intentionally created.
revoke all on table compare_v2.availability_source_sets,
                    compare_v2.availability_source_set_members,
                    compare_v2.forecast_emissions,
                    compare_v2.forecast_emission_events,
                    compare_v2.forecast_emission_feature_lineage
  from public, anon, authenticated;
grant select, insert on table compare_v2.availability_source_sets,
                              compare_v2.availability_source_set_members,
                              compare_v2.forecast_emissions,
                              compare_v2.forecast_emission_events,
                              compare_v2.forecast_emission_feature_lineage to service_role;
alter table compare_v2.availability_source_sets enable row level security;
alter table compare_v2.availability_source_set_members enable row level security;
alter table compare_v2.forecast_emissions enable row level security;
alter table compare_v2.forecast_emission_events enable row level security;
alter table compare_v2.forecast_emission_feature_lineage enable row level security;

revoke all on function compare_v2.canonical_nullable_numeric(jsonb),
  compare_v2.canonical_fixture_schedule_payload(public.fixtures),
  compare_v2.canonical_fixture_result_payload(public.fixtures,text),
  compare_v2.canonical_fixture_statistics_payload(public.fixtures,jsonb,text),
  compare_v2.capture_live_availability_revision(text,text,text,text,timestamptz,text,jsonb,text,timestamptz),
  compare_v2.upsert_availability_fixture(jsonb),
  compare_v2.capture_compare_v2_fixture_bundle(jsonb,jsonb,text,timestamptz,text,timestamptz,boolean),
  compare_v2.availability_revision_as_of(text,text,timestamptz),
  compare_v2.register_availability_source_set(bigint[]),
  compare_v2.evaluate_availability_gate(text,timestamptz),
  compare_v2.create_forecast_emission(integer,text,text,text,text,text,text,jsonb,jsonb),
  compare_v2.attach_forecast_emission_feature_lineage(uuid,text,text)
  from public, anon, authenticated;
grant execute on function compare_v2.capture_compare_v2_fixture_bundle(jsonb,jsonb,text,timestamptz,text,timestamptz,boolean),
  compare_v2.availability_revision_as_of(text,text,timestamptz),
  compare_v2.register_availability_source_set(bigint[]),
  compare_v2.evaluate_availability_gate(text,timestamptz),
  compare_v2.create_forecast_emission(integer,text,text,text,text,text,text,jsonb,jsonb),
  compare_v2.attach_forecast_emission_feature_lineage(uuid,text,text)
  to service_role;

alter default privileges in schema compare_v2 revoke all on tables from public, anon, authenticated;
alter default privileges in schema compare_v2 revoke execute on functions from public, anon, authenticated;

commit;
