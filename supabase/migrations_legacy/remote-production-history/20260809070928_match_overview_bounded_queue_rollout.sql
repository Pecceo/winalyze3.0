-- Bounded, priority-aware work ledger. Queue rows are normalized so poison payloads and
-- article prose can never be persisted here.
create table private.match_overview_jobs (
  job_id bigint generated always as identity primary key,
  fixture_id integer not null unique
    references public.fixtures(id) on delete cascade,
  refresh_kind text not null
    check (refresh_kind in ('initial', 'routine', 'final')),
  is_final_window boolean not null,
  scheduled_at timestamptz not null,
  kickoff_at timestamptz not null,
  read_count integer not null default 0 check (read_count >= 0),
  enqueued_at timestamptz not null default clock_timestamp(),
  visible_at timestamptz not null default clock_timestamp()
);
create index match_overview_jobs_priority_idx
  on private.match_overview_jobs (
    (case when is_final_window then 0 else 1 end),
    kickoff_at,
    fixture_id,
    visible_at
  );
create table private.match_overview_job_completions (
  fixture_id integer not null
    references public.fixtures(id) on delete cascade,
  refresh_kind text not null
    check (refresh_kind in ('initial', 'routine', 'final')),
  scheduled_at timestamptz not null,
  completed_at timestamptz not null default clock_timestamp(),
  primary key (fixture_id, refresh_kind)
);
create table private.match_overview_job_quarantine (
  quarantine_id bigint generated always as identity primary key,
  source_job_id bigint not null unique,
  fixture_id integer,
  read_count integer not null check (read_count >= 0),
  enqueued_at timestamptz not null,
  quarantined_at timestamptz not null default clock_timestamp(),
  reason text not null
    check (reason in ('invalid_payload', 'invalid_fixture', 'delivery_exhausted'))
);
revoke all on table private.match_overview_jobs,
  private.match_overview_job_completions,
  private.match_overview_job_quarantine
  from public, anon, authenticated, service_role;
alter table private.match_overview_jobs enable row level security;
alter table private.match_overview_job_completions enable row level security;
alter table private.match_overview_job_quarantine enable row level security;
-- Every install path leaves the historical producer absent during the namespace cutover. The
-- upgrade runbook additionally drains any invocation that started before this transaction.
do $$
begin
  perform cron.unschedule(job.jobid)
  from cron.job job
  where job.jobname = 'match-overview-worker';

  perform pg_advisory_xact_lock(hashtextextended('match_overview_generation_scheduler', 0));
  if exists (
    select 1
    from private.match_overview_generation_claims claim
    where claim.expires_at > clock_timestamp()
  ) then
    raise exception using
      errcode = '55000',
      message = 'match_overview.queue_cutover_requires_quiescence';
  end if;
  if to_regclass('pgmq.q_match_overview_generation') is not null then
    execute 'delete from pgmq.q_match_overview_generation';
  end if;
end;
$$;
create or replace function public.enqueue_due_match_overviews(
  p_now timestamptz,
  p_limit integer
)
returns integer
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  effective_limit integer := least(greatest(coalesce(p_limit, 1), 1), 10);
  queued integer := 0;
begin
  perform pg_advisory_xact_lock(hashtextextended('match_overview_generation_scheduler', 0));

  delete from private.match_overview_jobs job
  using public.fixtures fixture
  where fixture.id = job.fixture_id
    and (
      fixture.date < p_now + interval '30 minutes'
      or upper(coalesce(fixture.status, '')) in ('FT', 'AET', 'PEN', 'FTP')
      or upper(coalesce(fixture.status, '')) like 'FT%'
      or fixture.home_team_id is null
      or fixture.away_team_id is null
    )
    and not exists (
      select 1
      from private.match_overview_generation_claims claim
      where claim.fixture_id = job.fixture_id
        and claim.expires_at > clock_timestamp()
    )
    and job.visible_at <= clock_timestamp();

  drop table if exists pg_temp.match_overview_due_candidates;
  create temporary table match_overview_due_candidates on commit drop as
  with eligible as (
    select fixture.*
    from public.fixtures fixture
    where fixture.date >= p_now + interval '30 minutes'
      and fixture.home_team_id is not null
      and fixture.away_team_id is not null
      and upper(coalesce(fixture.status, '')) not in ('FT', 'AET', 'PEN', 'FTP')
      and upper(coalesce(fixture.status, '')) not like 'FT%'
  ), classified as (
    select
      fixture.id as fixture_id,
      fixture.date as kickoff_at,
      fixture.date <= p_now + interval '40 minutes' as is_final_window,
      case
        when not exists (
          select 1
          from public.match_overview_generations generation
          where generation.fixture_id = fixture.id
            and generation.status = 'published'
        ) and not exists (
          select 1
          from private.match_overview_job_completions completion
          where completion.fixture_id = fixture.id
            and completion.refresh_kind = 'initial'
            and completion.completed_at >= p_now - interval '24 hours'
        ) then 'initial'
        when fixture.date <= p_now + interval '40 minutes'
          and not exists (
            select 1
            from private.match_overview_job_completions completion
            where completion.fixture_id = fixture.id
              and completion.refresh_kind = 'final'
          )
          and not exists (
            select 1
            from public.match_overview_generations generation
            where generation.fixture_id = fixture.id
              and generation.refresh_kind = 'final'
              and generation.provider_request_id is not null
          ) then 'final'
        when fixture.date > p_now + interval '40 minutes'
          and exists (
          select 1
          from public.match_overview_generations generation
          where generation.fixture_id = fixture.id
            and generation.status = 'published'
        ) and not exists (
          select 1
          from private.match_overview_job_completions completion
          where completion.fixture_id = fixture.id
            and completion.refresh_kind = 'routine'
            and completion.completed_at >= p_now - interval '24 hours'
        ) and not exists (
          select 1
          from private.match_overview_request_reservations reservation
          join public.match_overview_generations generation
            on generation.id = reservation.generation_id
          where generation.fixture_id = fixture.id
            and reservation.reserved_at >= p_now - interval '24 hours'
        ) then 'routine'
        else null
      end as refresh_kind
    from eligible fixture
  )
  select fixture_id, kickoff_at, refresh_kind, is_final_window
  from classified
  where refresh_kind is not null
    and not exists (
      select 1
      from private.match_overview_generation_claims claim
      where claim.fixture_id = classified.fixture_id
        and claim.expires_at > clock_timestamp()
    )
    and not exists (
      select 1
      from private.match_overview_jobs active_job
      where active_job.fixture_id = classified.fixture_id
        and active_job.visible_at > clock_timestamp()
    )
  order by
    case when is_final_window then 0 else 1 end,
    kickoff_at,
    fixture_id
  limit greatest(
    effective_limit - (
      select count(*)::integer
      from private.match_overview_jobs job
      where job.visible_at > clock_timestamp()
        or exists (
          select 1
          from private.match_overview_generation_claims claim
          where claim.fixture_id = job.fixture_id
            and claim.expires_at > clock_timestamp()
        )
    ),
    0
  );

  insert into private.match_overview_jobs (
    fixture_id,
    refresh_kind,
    is_final_window,
    scheduled_at,
    kickoff_at,
    visible_at
  )
  select fixture_id, refresh_kind, is_final_window, p_now, kickoff_at, clock_timestamp()
  from pg_temp.match_overview_due_candidates
  on conflict (fixture_id) do update
  set refresh_kind = excluded.refresh_kind,
      is_final_window = excluded.is_final_window,
      scheduled_at = excluded.scheduled_at,
      kickoff_at = excluded.kickoff_at,
      read_count = case
        when private.match_overview_jobs.refresh_kind is distinct from excluded.refresh_kind
          or private.match_overview_jobs.is_final_window is distinct from excluded.is_final_window
        then 0
        else private.match_overview_jobs.read_count
      end,
      enqueued_at = case
        when private.match_overview_jobs.refresh_kind is distinct from excluded.refresh_kind
          or private.match_overview_jobs.is_final_window is distinct from excluded.is_final_window
        then clock_timestamp()
        else private.match_overview_jobs.enqueued_at
      end,
      visible_at = least(private.match_overview_jobs.visible_at, excluded.visible_at)
  where not exists (
    select 1
    from private.match_overview_generation_claims claim
    where claim.fixture_id = excluded.fixture_id
      and claim.expires_at > clock_timestamp()
  )
  and private.match_overview_jobs.visible_at <= clock_timestamp()
  and (
    private.match_overview_jobs.refresh_kind is distinct from excluded.refresh_kind
    or private.match_overview_jobs.is_final_window is distinct from excluded.is_final_window
    or private.match_overview_jobs.kickoff_at is distinct from excluded.kickoff_at
  );
  get diagnostics queued = row_count;

  -- Claimed rows are never evicted. All other rows are a top-N projection of current
  -- authoritative eligibility, so backlog stays bounded and new final-window work can pre-empt it.
  delete from private.match_overview_jobs job
  where job.visible_at <= clock_timestamp()
    and not exists (
      select 1
      from private.match_overview_generation_claims claim
      where claim.fixture_id = job.fixture_id
        and claim.expires_at > clock_timestamp()
    )
    and not exists (
      select 1
      from pg_temp.match_overview_due_candidates candidate
      where candidate.fixture_id = job.fixture_id
    );

  return queued;
end;
$$;
-- Reconcile the discarded legacy queue from authoritative fixture/generation state while the
-- worker is still quiesced. The first worker run reprojects this seed at its configured batch size.
select public.enqueue_due_match_overviews(clock_timestamp(), 5);
create or replace function public.read_match_overview_jobs(
  p_batch_size integer,
  p_visibility_timeout_seconds integer
)
returns table(
  msg_id bigint,
  read_ct integer,
  enqueued_at timestamptz,
  vt timestamptz,
  message jsonb
)
language sql
security definer
set search_path = public, private, pg_temp
as $$
  with guard as materialized (
    select pg_advisory_xact_lock(hashtextextended('match_overview_generation_scheduler', 0))
  ), selected as (
    select job.job_id
    from private.match_overview_jobs job
    cross join guard
    where job.visible_at <= clock_timestamp()
      and not exists (
        select 1
        from private.match_overview_generation_claims claim
        where claim.fixture_id = job.fixture_id
          and claim.expires_at > clock_timestamp()
      )
    order by
      case when job.is_final_window then 0 else 1 end,
      job.kickoff_at,
      job.fixture_id
    for update skip locked
    limit least(greatest(coalesce(p_batch_size, 1), 1), 10)
  ), claimed as (
    update private.match_overview_jobs job
    set read_count = job.read_count + 1,
        visible_at = clock_timestamp() + make_interval(
          secs => least(greatest(coalesce(p_visibility_timeout_seconds, 30), 30), 300)
        )
    from selected
    where job.job_id = selected.job_id
    returning job.*
  )
  select
    claimed.job_id,
    claimed.read_count,
    claimed.enqueued_at,
    claimed.visible_at,
    jsonb_build_object(
      'fixtureId', claimed.fixture_id,
      'refreshKind', claimed.refresh_kind,
      'scheduledAt', claimed.scheduled_at
    )
  from claimed
  order by
    case when claimed.is_final_window then 0 else 1 end,
    claimed.kickoff_at,
    claimed.fixture_id;
$$;
create or replace function public.archive_match_overview_job(p_msg_id bigint)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  archived private.match_overview_jobs%rowtype;
begin
  perform pg_advisory_xact_lock(hashtextextended('match_overview_generation_scheduler', 0));

  delete from private.match_overview_jobs
  where job_id = p_msg_id
  returning * into archived;

  if not found then
    return false;
  end if;

  insert into private.match_overview_job_completions (
    fixture_id,
    refresh_kind,
    scheduled_at,
    completed_at
  ) values (
    archived.fixture_id,
    archived.refresh_kind,
    archived.scheduled_at,
    clock_timestamp()
  )
  on conflict (fixture_id, refresh_kind) do update
  set scheduled_at = excluded.scheduled_at,
      completed_at = excluded.completed_at;
  return true;
end;
$$;
create or replace function public.quarantine_match_overview_job(
  p_msg_id bigint,
  p_reason text
)
returns boolean
language plpgsql
security definer
set search_path = public, private, pg_temp
as $$
declare
  quarantined private.match_overview_jobs%rowtype;
begin
  if p_reason not in ('invalid_payload', 'invalid_fixture', 'delivery_exhausted') then
    raise exception using errcode = '22023', message = 'match_overview.invalid_quarantine_reason';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('match_overview_generation_scheduler', 0));

  delete from private.match_overview_jobs
  where job_id = p_msg_id
  returning * into quarantined;

  if not found then
    return exists (
      select 1
      from private.match_overview_job_quarantine item
      where item.source_job_id = p_msg_id
        and item.reason = p_reason
    );
  end if;

  insert into private.match_overview_job_quarantine (
    source_job_id,
    fixture_id,
    read_count,
    enqueued_at,
    reason
  ) values (
    quarantined.job_id,
    quarantined.fixture_id,
    quarantined.read_count,
    quarantined.enqueued_at,
    p_reason
  )
  on conflict (source_job_id) do nothing;

  insert into private.match_overview_job_completions (
    fixture_id,
    refresh_kind,
    scheduled_at,
    completed_at
  ) values (
    quarantined.fixture_id,
    quarantined.refresh_kind,
    quarantined.scheduled_at,
    clock_timestamp()
  )
  on conflict (fixture_id, refresh_kind) do update
  set scheduled_at = excluded.scheduled_at,
      completed_at = excluded.completed_at;
  return true;
end;
$$;
revoke all on function public.enqueue_due_match_overviews(timestamptz, integer),
  public.read_match_overview_jobs(integer, integer),
  public.archive_match_overview_job(bigint),
  public.quarantine_match_overview_job(bigint, text)
  from public, anon, authenticated;
grant execute on function public.enqueue_due_match_overviews(timestamptz, integer),
  public.read_match_overview_jobs(integer, integer),
  public.archive_match_overview_job(bigint),
  public.quarantine_match_overview_job(bigint, text)
  to service_role;
-- The validation-only catalog is fetched once per worker invocation, independently of fixture
-- context, and never enters the writer prompt or either generation fingerprint. Explicit count,
-- item-length and UTF-8 byte limits fail closed before a catalog can enter application memory.
create function public.get_match_overview_validation_entities()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, private, pg_temp
as $$
declare
  catalog jsonb;
  catalog_items bigint;
  catalog_bytes bigint;
  longest_name integer;
begin
  with vocabulary as (
    select team.name
    from public.teams team
    where nullif(btrim(team.name), '') is not null
    union
    select player.name
    from public.players player
    where nullif(btrim(player.name), '') is not null
  ), normalized as (
    select distinct btrim(name) as name
    from vocabulary
  )
  select count(*),
         coalesce(sum(octet_length(name)), 0),
         coalesce(max(char_length(name)), 0),
         coalesce(jsonb_agg(name order by name), '[]'::jsonb)
  into catalog_items, catalog_bytes, longest_name, catalog
  from normalized;

  if catalog_items = 0
    or catalog_items > 100000
    or catalog_bytes > 8000000
    or longest_name > 200
  then
    raise exception using
      errcode = '54000',
      message = 'match_overview.validation_entity_catalog_out_of_bounds';
  end if;

  return catalog;
end;
$$;
revoke all on function public.get_match_overview_validation_entities()
  from public, anon, authenticated, service_role;
grant execute on function public.get_match_overview_validation_entities() to service_role;
-- Fail-closed, user-specific mobile rollout. Application roles can execute this projection but
-- cannot inspect or mutate its private source tables.
create table private.match_overview_rollout_config (
  singleton boolean primary key default true check (singleton),
  global_enabled boolean not null default false,
  internal_enabled boolean not null default false,
  kill_switch boolean not null default true,
  revision bigint not null default 1 check (revision > 0),
  expires_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp()
);
create table private.match_overview_internal_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default clock_timestamp()
);
insert into private.match_overview_rollout_config (
  singleton,
  global_enabled,
  internal_enabled,
  kill_switch,
  revision,
  expires_at
) values (true, false, false, true, 1, clock_timestamp())
on conflict (singleton) do nothing;
revoke all on table private.match_overview_rollout_config,
  private.match_overview_internal_users
  from public, anon, authenticated, service_role;
alter table private.match_overview_rollout_config enable row level security;
alter table private.match_overview_internal_users enable row level security;
create function public.get_match_overview_rollout()
returns table(
  enabled boolean,
  kill_switch boolean,
  cohort text,
  revision bigint,
  expires_at timestamptz
)
language sql
stable
security definer
set search_path = public, private, auth, pg_temp
as $$
  select
    case
      when config.kill_switch or config.expires_at <= clock_timestamp() then false
      when config.global_enabled then true
      when config.internal_enabled and member.user_id is not null then true
      else false
    end as enabled,
    config.kill_switch or config.expires_at <= clock_timestamp() as kill_switch,
    case
      when config.kill_switch or config.expires_at <= clock_timestamp() then 'none'
      when config.global_enabled then 'global'
      when config.internal_enabled and member.user_id is not null then 'internal'
      else 'none'
    end as cohort,
    config.revision,
    config.expires_at
  from private.match_overview_rollout_config config
  left join private.match_overview_internal_users member
    on member.user_id = auth.uid()
  where config.singleton;
$$;
revoke all on function public.get_match_overview_rollout()
  from public, service_role;
grant execute on function public.get_match_overview_rollout() to anon, authenticated;
