begin;

-- Phase 7.4.4: prospective match-statistics capture is intentionally OFF
-- until the service role records an append-only activation event.  The event
-- timestamp is database-owned and is the only activation epoch used by the
-- capture classifier.
set local lock_timeout = '5s';

create table compare_v2.fixture_statistics_capture_control_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('ACTIVATED', 'DISABLED')),
  recorded_at timestamptz not null default clock_timestamp(),
  recorded_by name not null default session_user,
  provenance jsonb not null check (jsonb_typeof(provenance) = 'object')
);

comment on table compare_v2.fixture_statistics_capture_control_events is
  'Append-only Phase 7.4.4 control plane. ACTIVATED recorded_at is the DB-owned PROSPECTIVE_CAPTURE_EPOCH.';

create index fixture_statistics_capture_control_events_latest_idx
  on compare_v2.fixture_statistics_capture_control_events (id desc);

create trigger trg_fixture_statistics_capture_control_events_immutable_update
before update on compare_v2.fixture_statistics_capture_control_events
for each row execute function compare_v2.reject_mutation();

create trigger trg_fixture_statistics_capture_control_events_immutable_delete
before delete on compare_v2.fixture_statistics_capture_control_events
for each row execute function compare_v2.reject_mutation();

alter table compare_v2.fixture_statistics_capture_control_events enable row level security;
revoke all on table compare_v2.fixture_statistics_capture_control_events from public, anon, authenticated;
grant select, insert on table compare_v2.fixture_statistics_capture_control_events to service_role;

create or replace function compare_v2.fixture_statistics_capture_active_epoch()
returns timestamptz
language sql
stable
security invoker
set search_path = compare_v2, pg_temp
as $$
  select case when event_type = 'ACTIVATED' then recorded_at else null end
  from compare_v2.fixture_statistics_capture_control_events
  order by id desc
  limit 1;
$$;

create or replace function compare_v2.activate_fixture_statistics_capture(
  p_provenance jsonb
)
returns table(activation_event_id bigint, prospective_capture_epoch timestamptz)
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare
  v_event compare_v2.fixture_statistics_capture_control_events%rowtype;
begin
  if jsonb_typeof(p_provenance) <> 'object'
     or not (p_provenance ?& array[
       'operator_action_ref',
       'dispatcher_workflow_id',
       'dispatcher_version_id',
       'dispatcher_export_sha256',
       'single_fixture_workflow_id',
       'single_fixture_version_id',
       'single_fixture_export_sha256'
     ]) then
    raise exception using errcode = '22023',
      message = 'compare_v2: prospective capture activation provenance is incomplete';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_statistics_capture_control', 0));
  if compare_v2.fixture_statistics_capture_active_epoch() is not null then
    raise exception using errcode = '22023',
      message = 'compare_v2: fixture_statistics capture is already active';
  end if;

  insert into compare_v2.fixture_statistics_capture_control_events(event_type, provenance)
  values ('ACTIVATED', p_provenance)
  returning * into v_event;

  return query select v_event.id, v_event.recorded_at;
end;
$$;

create or replace function compare_v2.disable_fixture_statistics_capture(
  p_provenance jsonb
)
returns table(disabled_event_id bigint, disabled_at timestamptz)
language plpgsql
security invoker
set search_path = compare_v2, pg_temp
as $$
declare
  v_event compare_v2.fixture_statistics_capture_control_events%rowtype;
begin
  if jsonb_typeof(p_provenance) <> 'object' or not (p_provenance ? 'operator_action_ref') then
    raise exception using errcode = '22023',
      message = 'compare_v2: prospective capture disable provenance is incomplete';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('compare_v2:fixture_statistics_capture_control', 0));
  if compare_v2.fixture_statistics_capture_active_epoch() is null then
    raise exception using errcode = '22023',
      message = 'compare_v2: fixture_statistics capture is not active';
  end if;

  insert into compare_v2.fixture_statistics_capture_control_events(event_type, provenance)
  values ('DISABLED', p_provenance)
  returning * into v_event;

  return query select v_event.id, v_event.recorded_at;
end;
$$;

-- This helper runs after the existing raw writer has completed, but in the
-- same transaction.  Any capture failure therefore rolls back the raw write.
-- It intentionally leaves every non-FT write untouched and un-certified.
create or replace function compare_v2.capture_fixture_statistics_from_sync(
  p_fixture_id integer
)
returns jsonb
language plpgsql
security invoker
set search_path = compare_v2, public, pg_temp
as $$
declare
  v_epoch timestamptz;
  v_fixture public.fixtures%rowtype;
  v_statistics public.match_statistics%rowtype;
  v_statistics_json jsonb;
  v_live_payload jsonb;
  v_content jsonb;
  v_existing_mode text;
  v_has_prior_revision boolean;
  v_mode text;
  v_capture record;
begin
  v_epoch := compare_v2.fixture_statistics_capture_active_epoch();
  if v_epoch is null then
    return jsonb_build_object('capture_status', 'OFF');
  end if;

  select * into v_fixture
  from public.fixtures
  where id = p_fixture_id;

  if not found then
    raise exception using errcode = '22023',
      message = 'compare_v2: sync capture fixture is missing after raw write';
  end if;

  if v_fixture.status is distinct from 'FT' then
    return jsonb_build_object('capture_status', 'NON_FT_RAW_PRESERVED', 'fixture_id', p_fixture_id);
  end if;

  -- A future kickoff with a malformed FT payload must not turn the existing
  -- raw writer into a failure; it is not an observed final statistic.
  if v_fixture.date is null or v_fixture.date > clock_timestamp() then
    return jsonb_build_object('capture_status', 'TEMPORALLY_INELIGIBLE_RAW_PRESERVED', 'fixture_id', p_fixture_id);
  end if;

  select * into v_statistics
  from public.match_statistics
  where fixture_id = p_fixture_id;

  if not found then
    return jsonb_build_object('capture_status', 'NO_STATISTICS_RAW_PRESERVED', 'fixture_id', p_fixture_id);
  end if;

  v_statistics_json := to_jsonb(v_statistics);
  v_live_payload := compare_v2.canonical_fixture_statistics_payload(v_fixture, v_statistics_json, 'LIVE');
  v_content := v_live_payload - 'ingestion_mode';

  -- A retry with the same statistical content must keep its original mode so
  -- ingestion metadata cannot create a duplicate semantic revision.
  select l.ingestion_mode into v_existing_mode
  from compare_v2.availability_ledger l
  where l.source_type = 'fixture_statistics_ft'
    and l.source_entity_key = 'fixture:' || p_fixture_id
    and (l.payload - 'ingestion_mode') = v_content
  order by l.id desc
  limit 1;

  if found then
    v_mode := v_existing_mode;
  else
    select exists(
      select 1
      from compare_v2.availability_ledger l
      where l.source_type = 'fixture_statistics_ft'
        and l.source_entity_key = 'fixture:' || p_fixture_id
    ) into v_has_prior_revision;

    if v_has_prior_revision then
      v_mode := 'REPAIR';
    elsif v_fixture.date >= v_epoch then
      v_mode := 'LIVE';
    else
      -- No arbitrary age threshold: any pre-epoch event first encountered
      -- after activation is explicitly BACKFILL, never silently LIVE.
      v_mode := 'BACKFILL';
    end if;
  end if;

  select * into v_capture
  from compare_v2.capture_live_availability_revision(
    'fixture_statistics_ft',
    'public.match_statistics',
    'fixture:' || p_fixture_id,
    'observed_event',
    v_fixture.date,
    'lower_bound',
    compare_v2.canonical_fixture_statistics_payload(v_fixture, v_statistics_json, v_mode),
    v_mode,
    null
  );

  return jsonb_build_object(
    'capture_status', 'CAPTURED',
    'fixture_id', p_fixture_id,
    'ingestion_mode', v_mode,
    'ledger_id', v_capture.ledger_id,
    'created', v_capture.created,
    'payload_hash', v_capture.payload_hash,
    'first_available_at', v_capture.first_available_at
  );
end;
$$;

-- Preserve the existing public RPC identity and its raw-write semantics. The
-- sole behavior inserted below is the capture call immediately after the
-- successful match-statistics replacement, in the same transaction.
create or replace function public.sync_fixture_complete(
  p_fixture jsonb,
  p_events jsonb,
  p_match_statistics jsonb,
  p_lineups jsonb,
  p_player_stats jsonb,
  p_workflow_name text default 'fixture_complete'
)
returns jsonb
language plpgsql
as $$
declare
  v_fixture_id integer;
  v_fixture_date timestamptz;
  v_prev_attempt_count integer := 0;
  v_new_attempt_count integer := 0;
  v_workflow_name text := coalesce(nullif(p_workflow_name, ''), 'fixture_complete');

  v_has_skips boolean := false;
  v_has_missing_blocks boolean := false;

  v_events_count integer := coalesce(jsonb_array_length(coalesce(p_events, '[]'::jsonb)), 0);
  v_lineups_count integer := coalesce(jsonb_array_length(coalesce(p_lineups, '[]'::jsonb)), 0);
  v_player_stats_count integer := coalesce(jsonb_array_length(coalesce(p_player_stats, '[]'::jsonb)), 0);
  v_has_match_statistics boolean := p_match_statistics is not null and p_match_statistics <> '{}'::jsonb;

  v_events_inserted integer := 0;
  v_events_skipped integer := 0;
  v_lineups_inserted integer := 0;
  v_player_stats_inserted integer := 0;
  v_lineups_skipped integer := 0;
  v_player_stats_skipped integer := 0;

  v_status text;
  v_next_retry_at timestamptz;
begin
  if p_fixture is null or p_fixture = '{}'::jsonb then
    raise exception 'p_fixture mancante';
  end if;

  v_fixture_id := (p_fixture->>'id')::integer;
  v_fixture_date := coalesce((p_fixture->>'date')::timestamptz, now());

  if v_fixture_id is null then
    raise exception 'fixture_id mancante nel payload fixture';
  end if;

  select coalesce((
    select pf.attempt_count
    from public.processed_fixtures pf
    where pf.fixture_id = v_fixture_id
    limit 1
  ), 0)
  into v_prev_attempt_count;

  insert into public.fixtures (
    id,
    league_id,
    season_id,
    home_team_id,
    away_team_id,
    date,
    status,
    round,
    score_home,
    score_away,
    referee_id
  )
  select
    x.id,
    x.league_id,
    x.season_id,
    x.home_team_id,
    x.away_team_id,
    x.date,
    x.status,
    x.round,
    x.score_home,
    x.score_away,
    x.referee_id
  from jsonb_to_record(p_fixture) as x(
    id integer,
    league_id integer,
    season_id integer,
    home_team_id integer,
    away_team_id integer,
    date timestamptz,
    status text,
    round text,
    score_home integer,
    score_away integer,
    referee_id integer
  )
  on conflict (id) do update
  set
    league_id = excluded.league_id,
    season_id = excluded.season_id,
    home_team_id = excluded.home_team_id,
    away_team_id = excluded.away_team_id,
    date = excluded.date,
    status = excluded.status,
    round = excluded.round,
    score_home = excluded.score_home,
    score_away = excluded.score_away,
    referee_id = excluded.referee_id;

  if v_has_match_statistics then
    delete from public.match_statistics
    where fixture_id = v_fixture_id;

    insert into public.match_statistics
    select *
    from jsonb_populate_record(null::public.match_statistics, p_match_statistics);

    -- No exception is absorbed here: raw state and any prospective availability
    -- revision are atomically committed or rolled back together.
    perform compare_v2.capture_fixture_statistics_from_sync(v_fixture_id);
  end if;

  begin
    if v_events_count > 0 then
      delete from public.events
      where fixture_id = v_fixture_id;

      with src as (
        select *
        from jsonb_populate_recordset(null::public.events, p_events)
      ),
      normalized as (
        select
          s.id,
          s.fixture_id,
          s.type,
          case when p1.id is not null then s.player_id else null end as player_id,
          case when p2.id is not null then s.related_player_id else null end as related_player_id,
          s.info,
          s.minute,
          case when tm.id is not null then s.participant_id else null end as participant_id
        from src s
        left join public.players p1 on p1.id = s.player_id
        left join public.players p2 on p2.id = s.related_player_id
        left join public.teams tm on tm.id = s.participant_id
        where exists (select 1 from public.type tt where tt.id = s.type)
      )
      insert into public.events (
        id, fixture_id, type, player_id, related_player_id, info, minute, participant_id
      )
      select
        n.id, n.fixture_id, n.type, n.player_id, n.related_player_id, n.info, n.minute, n.participant_id
      from normalized n;

      get diagnostics v_events_inserted = row_count;
      v_events_skipped := greatest(v_events_count - v_events_inserted, 0);
    end if;
  exception
    when others then
      v_events_inserted := 0;
      v_events_skipped := v_events_count;
      raise warning 'events skipped for fixture %: %', v_fixture_id, sqlerrm;
  end;

  begin
    if v_lineups_count > 0 then
      delete from public.lineups
      where fixture_id = v_fixture_id;

      with src as (
        select *
        from jsonb_populate_recordset(null::public.lineups, p_lineups)
      )
      insert into public.lineups
      select s.*
      from src s
      where s.player_id is not null
        and exists (select 1 from public.players p where p.id = s.player_id);

      get diagnostics v_lineups_inserted = row_count;
      v_lineups_skipped := greatest(v_lineups_count - v_lineups_inserted, 0);
    end if;
  exception
    when others then
      v_lineups_inserted := 0;
      v_lineups_skipped := v_lineups_count;
      raise warning 'lineups skipped for fixture %: %', v_fixture_id, sqlerrm;
  end;

  begin
    if v_player_stats_count > 0 then
      delete from public.player_stats_match
      where fixture_id = v_fixture_id;

      with src as (
        select *
        from jsonb_populate_recordset(null::public.player_stats_match, p_player_stats)
      )
      insert into public.player_stats_match (
        fixture_id, player_id, successful_dribbles, interceptions, shots_total,
        key_passes, shots_blocked_offensive, shots_blocked_defensive, aerials_won,
        total_duels, duels_won, accurate_passes, accurate_passes_percentage,
        dribble_attempts, minutes_played, shots_on_target, goals, fouls, passes,
        touches, fouls_drawn, tackles, dribbled_past, shots_off_target, clearances,
        assists, long_balls, long_balls_won, backward_passes, possession_lost,
        rating, aerials, ball_recovery, aerials_lost, long_balls_won_percentage,
        aerials_won_percentage, duels_won_percentage, tackles_won,
        passes_in_final_third, duels_lost, tackles_won_percentage, saves,
        yellow_cards, red_cards, player_team_id, captain, hit_woodwork, offsides,
        blocked_shots, shots_blocked, total_crosses, accurate_crosses, through_balls,
        through_balls_won, second_yellow_cards, injuries, substitutions, dispossessed,
        goals_conceded, cleansheets, saves_inside_box, big_chances_created,
        big_chances_missed, penalties_taken, penalties_scored, penalties_missed,
        penalties_saved, expected_goals, expected_goals_on_target, expected_assists,
        expected_goals_prevented, extra_stats
      )
      select
        s.fixture_id, s.player_id,
        coalesce(s.successful_dribbles, 0), coalesce(s.interceptions, 0),
        coalesce(s.shots_total, 0), coalesce(s.key_passes, 0),
        coalesce(s.shots_blocked_offensive, 0), coalesce(s.shots_blocked_defensive, 0),
        coalesce(s.aerials_won, 0), coalesce(s.total_duels, 0), coalesce(s.duels_won, 0),
        coalesce(s.accurate_passes, 0), coalesce(s.accurate_passes_percentage, 0),
        coalesce(s.dribble_attempts, 0), coalesce(s.minutes_played, 0),
        coalesce(s.shots_on_target, 0), coalesce(s.goals, 0), coalesce(s.fouls, 0),
        coalesce(s.passes, 0), coalesce(s.touches, 0), coalesce(s.fouls_drawn, 0),
        coalesce(s.tackles, 0), coalesce(s.dribbled_past, 0),
        coalesce(s.shots_off_target, 0), coalesce(s.clearances, 0), coalesce(s.assists, 0),
        coalesce(s.long_balls, 0), coalesce(s.long_balls_won, 0),
        coalesce(s.backward_passes, 0), coalesce(s.possession_lost, 0), s.rating,
        coalesce(s.aerials, 0), coalesce(s.ball_recovery, 0), coalesce(s.aerials_lost, 0),
        coalesce(s.long_balls_won_percentage, 0), coalesce(s.aerials_won_percentage, 0),
        coalesce(s.duels_won_percentage, 0), coalesce(s.tackles_won, 0),
        coalesce(s.passes_in_final_third, 0), coalesce(s.duels_lost, 0),
        coalesce(s.tackles_won_percentage, 0), coalesce(s.saves, 0),
        coalesce(s.yellow_cards, 0), coalesce(s.red_cards, 0), s.player_team_id,
        s.captain, coalesce(s.hit_woodwork, 0), coalesce(s.offsides, 0),
        coalesce(s.blocked_shots, 0), coalesce(s.shots_blocked, 0),
        coalesce(s.total_crosses, 0), coalesce(s.accurate_crosses, 0),
        coalesce(s.through_balls, 0), coalesce(s.through_balls_won, 0),
        coalesce(s.second_yellow_cards, 0), coalesce(s.injuries, 0),
        coalesce(s.substitutions, 0), coalesce(s.dispossessed, 0),
        coalesce(s.goals_conceded, 0), coalesce(s.cleansheets, 0),
        coalesce(s.saves_inside_box, 0), coalesce(s.big_chances_created, 0),
        coalesce(s.big_chances_missed, 0), coalesce(s.penalties_taken, 0),
        coalesce(s.penalties_scored, 0), coalesce(s.penalties_missed, 0),
        coalesce(s.penalties_saved, 0), coalesce(s.expected_goals, 0),
        coalesce(s.expected_goals_on_target, 0), coalesce(s.expected_assists, 0),
        coalesce(s.expected_goals_prevented, 0), coalesce(s.extra_stats, '{}'::jsonb)
      from src s
      where s.player_id is not null
        and exists (select 1 from public.players p where p.id = s.player_id);

      get diagnostics v_player_stats_inserted = row_count;
      v_player_stats_skipped := greatest(v_player_stats_count - v_player_stats_inserted, 0);
    end if;
  exception
    when others then
      v_player_stats_inserted := 0;
      v_player_stats_skipped := v_player_stats_count;
      raise warning 'player_stats_match skipped for fixture %: %', v_fixture_id, sqlerrm;
  end;

  v_has_skips :=
       v_events_skipped > 0
    or v_lineups_skipped > 0
    or v_player_stats_skipped > 0;

  v_has_missing_blocks :=
       not v_has_match_statistics
    or v_events_inserted = 0
    or v_lineups_inserted = 0
    or v_player_stats_inserted = 0;

  if not v_has_missing_blocks and not v_has_skips then
    v_status := 'complete';
    v_next_retry_at := null;
  elsif (v_prev_attempt_count + 1) >= 12
     or now() >= (v_fixture_date + interval '72 hours') then
    v_status := 'closed_partial';
    v_next_retry_at := null;
  else
    v_status := 'partial_complete';
    v_next_retry_at := now() + interval '6 hours';
  end if;

  insert into public.processed_fixtures (
    fixture_id, processed_at, workflow_name, status, has_events,
    has_match_statistics, has_lineups, has_player_stats, attempt_count,
    first_attempt_at, last_attempt_at, next_retry_at, closed_at, last_error
  )
  values (
    v_fixture_id,
    case when v_status in ('complete', 'closed_partial') then now() else null end,
    v_workflow_name, v_status, v_events_inserted > 0, v_has_match_statistics,
    v_lineups_inserted > 0, v_player_stats_inserted > 0, v_prev_attempt_count + 1,
    now(), now(), v_next_retry_at,
    case when v_status = 'closed_partial' then now() else null end,
    null
  )
  on conflict (fixture_id) do update
  set
    workflow_name = excluded.workflow_name,
    status = excluded.status,
    has_events = excluded.has_events,
    has_match_statistics = excluded.has_match_statistics,
    has_lineups = excluded.has_lineups,
    has_player_stats = excluded.has_player_stats,
    attempt_count = coalesce(public.processed_fixtures.attempt_count, 0) + 1,
    first_attempt_at = coalesce(public.processed_fixtures.first_attempt_at, excluded.first_attempt_at),
    last_attempt_at = excluded.last_attempt_at,
    processed_at = case when excluded.processed_at is not null then excluded.processed_at else public.processed_fixtures.processed_at end,
    next_retry_at = excluded.next_retry_at,
    closed_at = case when excluded.closed_at is not null then excluded.closed_at else public.processed_fixtures.closed_at end,
    last_error = null
  returning attempt_count into v_new_attempt_count;

  return jsonb_build_object(
    'fixture_id', v_fixture_id,
    'workflow_name', v_workflow_name,
    'status', v_status,
    'has_events', (v_events_inserted > 0),
    'has_match_statistics', v_has_match_statistics,
    'has_lineups', (v_lineups_inserted > 0),
    'has_player_stats', (v_player_stats_inserted > 0),
    'events_inserted', v_events_inserted,
    'events_skipped', v_events_skipped,
    'lineups_inserted', v_lineups_inserted,
    'lineups_skipped', v_lineups_skipped,
    'player_stats_inserted', v_player_stats_inserted,
    'player_stats_skipped', v_player_stats_skipped,
    'attempt_count', v_new_attempt_count
  );
end;
$$;

revoke all on function public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text)
  from public, anon, authenticated;
grant execute on function public.sync_fixture_complete(jsonb,jsonb,jsonb,jsonb,jsonb,text)
  to postgres, service_role;

revoke all on function compare_v2.fixture_statistics_capture_active_epoch(),
  compare_v2.activate_fixture_statistics_capture(jsonb),
  compare_v2.disable_fixture_statistics_capture(jsonb),
  compare_v2.capture_fixture_statistics_from_sync(integer)
  from public, anon, authenticated;
grant execute on function compare_v2.fixture_statistics_capture_active_epoch(),
  compare_v2.activate_fixture_statistics_capture(jsonb),
  compare_v2.disable_fixture_statistics_capture(jsonb),
  compare_v2.capture_fixture_statistics_from_sync(integer)
  to service_role;

alter default privileges in schema compare_v2 revoke all on tables from public, anon, authenticated;
alter default privileges in schema compare_v2 revoke execute on functions from public, anon, authenticated;

commit;
