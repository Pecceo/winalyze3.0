begin;

create table public.fixture_goal_model_emissions (
  id bigint generated always as identity primary key,
  fixture_id integer not null references public.fixtures(id) on delete cascade,
  model_family text not null,
  raw_model_version text not null,
  run_key text not null,
  config_hash text,
  lambda_home numeric(12, 6) not null,
  lambda_away numeric(12, 6) not null,
  generated_at timestamp with time zone not null,
  inputs_as_of timestamp with time zone not null,
  status text not null default 'canonical',
  superseded_at timestamp with time zone,
  superseded_by_id bigint,
  created_at timestamp with time zone not null default now(),
  constraint fixture_goal_model_emissions_model_family_check
    check (model_family = 'classic_goal_1x2'),
  constraint fixture_goal_model_emissions_raw_model_version_check
    check (length(btrim(raw_model_version)) > 0),
  constraint fixture_goal_model_emissions_run_key_check
    check (length(btrim(run_key)) > 0),
  constraint fixture_goal_model_emissions_config_hash_check
    check (config_hash is null or length(btrim(config_hash)) > 0),
  constraint fixture_goal_model_emissions_lambda_pair_check
    check (
      lambda_home > 0
      and lambda_away > 0
      and lambda_home <> 'NaN'::numeric
      and lambda_away <> 'NaN'::numeric
      and lambda_home <> 'Infinity'::numeric
      and lambda_away <> 'Infinity'::numeric
      and lambda_home <> '-Infinity'::numeric
      and lambda_away <> '-Infinity'::numeric
    ),
  constraint fixture_goal_model_emissions_inputs_as_of_check
    check (inputs_as_of <= generated_at),
  constraint fixture_goal_model_emissions_status_check
    check (status in ('canonical', 'superseded')),
  constraint fixture_goal_model_emissions_canonical_lifecycle_check
    check (
      status <> 'canonical'
      or (superseded_at is null and superseded_by_id is null)
    ),
  constraint fixture_goal_model_emissions_not_self_superseded_check
    check (superseded_by_id is null or superseded_by_id <> id)
);

alter table public.fixture_goal_model_emissions
  add constraint fixture_goal_model_emissions_superseded_by_id_fkey
  foreign key (superseded_by_id)
  references public.fixture_goal_model_emissions(id)
  on delete restrict
  deferrable initially deferred;

create unique index fixture_goal_model_emissions_canonical_uidx
  on public.fixture_goal_model_emissions (fixture_id, model_family)
  where status = 'canonical';

create unique index fixture_goal_model_emissions_run_uidx
  on public.fixture_goal_model_emissions (
    fixture_id,
    model_family,
    raw_model_version,
    run_key
  );

create index fixture_goal_model_emissions_read_idx
  on public.fixture_goal_model_emissions (fixture_id, model_family, generated_at desc, id desc);

comment on table public.fixture_goal_model_emissions is
  'Immutable fixture-level Classic Compare goal-model payloads with mutable canonical/superseded lifecycle only.';
comment on column public.fixture_goal_model_emissions.config_hash is
  'Nullable until the external producer has a reliable configuration hash contract; blank values are forbidden.';
comment on column public.fixture_goal_model_emissions.run_key is
  'Required logical identity supplied by the producer; the database never generates a run key.';

create or replace function public.fixture_goal_model_emissions_validate_canonical_pre_match()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_kickoff timestamp with time zone;
begin
  if new.status <> 'canonical' then
    return new;
  end if;

  select fixture.date
  into v_kickoff
  from public.fixtures fixture
  where fixture.id = new.fixture_id;

  if v_kickoff is null then
    raise check_violation using
      message = 'fixture_goal_model_emissions: canonical emission requires a fixture kickoff';
  end if;

  if new.generated_at >= v_kickoff then
    raise check_violation using
      message = 'fixture_goal_model_emissions: canonical emission must be generated before kickoff';
  end if;

  return new;
end;
$$;

create or replace function public.fixture_goal_model_emissions_enforce_payload_immutability()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if new.id is distinct from old.id
    or new.fixture_id is distinct from old.fixture_id
    or new.model_family is distinct from old.model_family
    or new.raw_model_version is distinct from old.raw_model_version
    or new.run_key is distinct from old.run_key
    or new.config_hash is distinct from old.config_hash
    or new.lambda_home is distinct from old.lambda_home
    or new.lambda_away is distinct from old.lambda_away
    or new.generated_at is distinct from old.generated_at
    or new.inputs_as_of is distinct from old.inputs_as_of
    or new.created_at is distinct from old.created_at then
    raise exception using
      errcode = 'P0001',
      message = 'fixture_goal_model_emissions: prediction payload is immutable';
  end if;

  return new;
end;
$$;

create or replace function public.fixture_goal_model_emissions_assert_lifecycle_integrity()
returns trigger
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_emission public.fixture_goal_model_emissions%rowtype;
  v_successor public.fixture_goal_model_emissions%rowtype;
begin
  -- A deferred constraint trigger is queued for every lifecycle update. Read
  -- the row again so a valid in-transaction supersession is assessed at its
  -- final state, not from the intermediate UPDATE image.
  select *
  into v_emission
  from public.fixture_goal_model_emissions emission
  where emission.id = new.id;

  if not found then
    return null;
  end if;

  if v_emission.status = 'canonical' then
    if v_emission.superseded_at is not null or v_emission.superseded_by_id is not null then
      raise check_violation using
        message = 'fixture_goal_model_emissions: canonical lifecycle metadata must be null';
    end if;
    return null;
  end if;

  if v_emission.superseded_at is null or v_emission.superseded_by_id is null then
    raise check_violation using
      message = 'fixture_goal_model_emissions: superseded emission requires successor metadata';
  end if;

  if v_emission.superseded_at < v_emission.generated_at then
    raise check_violation using
      message = 'fixture_goal_model_emissions: superseded_at cannot precede generated_at';
  end if;

  select *
  into v_successor
  from public.fixture_goal_model_emissions emission
  where emission.id = v_emission.superseded_by_id;

  if not found
    or v_successor.fixture_id is distinct from v_emission.fixture_id
    or v_successor.model_family is distinct from v_emission.model_family
    or v_successor.status <> 'canonical' then
    raise check_violation using
      message = 'fixture_goal_model_emissions: successor must be canonical for the same fixture and model family';
  end if;

  return null;
end;
$$;

create trigger trg_fixture_goal_model_emissions_validate_canonical_pre_match
  before insert or update of fixture_id, generated_at, status
  on public.fixture_goal_model_emissions
  for each row
  execute function public.fixture_goal_model_emissions_validate_canonical_pre_match();

create trigger trg_fixture_goal_model_emissions_enforce_payload_immutability
  before update on public.fixture_goal_model_emissions
  for each row
  execute function public.fixture_goal_model_emissions_enforce_payload_immutability();

create constraint trigger trg_fixture_goal_model_emissions_lifecycle_integrity
  after insert or update on public.fixture_goal_model_emissions
  deferrable initially deferred
  for each row
  execute function public.fixture_goal_model_emissions_assert_lifecycle_integrity();

create or replace function public.emit_fixture_goal_model_emission(
  p_fixture_id integer,
  p_model_family text,
  p_raw_model_version text,
  p_run_key text,
  p_config_hash text,
  p_lambda_home numeric,
  p_lambda_away numeric,
  p_generated_at timestamp with time zone,
  p_inputs_as_of timestamp with time zone
)
returns bigint
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_kickoff timestamp with time zone;
  v_previous_id bigint;
  v_emission_id bigint;
begin
  if p_model_family is distinct from 'classic_goal_1x2' then
    raise exception using
      errcode = '22023',
      message = 'fixture_goal_model_emissions: unsupported model family';
  end if;

  if coalesce(length(btrim(p_raw_model_version)), 0) = 0
    or coalesce(length(btrim(p_run_key)), 0) = 0 then
    raise exception using
      errcode = '22023',
      message = 'fixture_goal_model_emissions: raw_model_version and run_key are required';
  end if;

  if p_config_hash is not null and length(btrim(p_config_hash)) = 0 then
    raise exception using
      errcode = '22023',
      message = 'fixture_goal_model_emissions: config_hash cannot be blank';
  end if;

  if p_lambda_home is null
    or p_lambda_away is null
    or p_lambda_home <= 0
    or p_lambda_away <= 0
    or p_lambda_home in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric)
    or p_lambda_away in ('NaN'::numeric, 'Infinity'::numeric, '-Infinity'::numeric) then
    raise exception using
      errcode = '22023',
      message = 'fixture_goal_model_emissions: lambda pair must be finite and strictly positive';
  end if;

  if p_generated_at is null or p_inputs_as_of is null or p_inputs_as_of > p_generated_at then
    raise exception using
      errcode = '22023',
      message = 'fixture_goal_model_emissions: invalid generation timestamps';
  end if;

  perform pg_advisory_xact_lock(p_fixture_id::bigint);

  select fixture.date
  into v_kickoff
  from public.fixtures fixture
  where fixture.id = p_fixture_id
  for share;

  if not found then
    raise exception using
      errcode = 'P0001',
      message = 'fixture_goal_model_emissions: fixture not found';
  end if;

  if v_kickoff is null or p_generated_at >= v_kickoff then
    raise exception using
      errcode = '22023',
      message = 'fixture_goal_model_emissions: canonical emission must be generated before kickoff';
  end if;

  update public.fixture_goal_model_emissions emission
  set
    status = 'superseded',
    superseded_at = clock_timestamp(),
    superseded_by_id = null
  where emission.fixture_id = p_fixture_id
    and emission.model_family = p_model_family
    and emission.status = 'canonical'
  returning emission.id into v_previous_id;

  insert into public.fixture_goal_model_emissions (
    fixture_id,
    model_family,
    raw_model_version,
    run_key,
    config_hash,
    lambda_home,
    lambda_away,
    generated_at,
    inputs_as_of,
    status
  )
  values (
    p_fixture_id,
    p_model_family,
    p_raw_model_version,
    p_run_key,
    p_config_hash,
    p_lambda_home,
    p_lambda_away,
    p_generated_at,
    p_inputs_as_of,
    'canonical'
  )
  returning id into v_emission_id;

  if v_previous_id is not null then
    update public.fixture_goal_model_emissions emission
    set superseded_by_id = v_emission_id
    where emission.id = v_previous_id;
  end if;

  return v_emission_id;
end;
$$;

create or replace function public.get_fixture_goal_model_canonical_emission(
  p_fixture_id integer,
  p_model_family text
)
returns table (
  emission_id bigint,
  fixture_id integer,
  model_family text,
  raw_model_version text,
  run_key text,
  config_hash text,
  lambda_home numeric,
  lambda_away numeric,
  generated_at timestamp with time zone,
  inputs_as_of timestamp with time zone
)
language sql
stable
security invoker
set search_path = public, pg_temp
as $$
  select
    emission.id,
    emission.fixture_id,
    emission.model_family,
    emission.raw_model_version,
    emission.run_key,
    emission.config_hash,
    emission.lambda_home,
    emission.lambda_away,
    emission.generated_at,
    emission.inputs_as_of
  from public.fixture_goal_model_emissions emission
  join public.fixtures fixture on fixture.id = emission.fixture_id
  where emission.fixture_id = p_fixture_id
    and emission.model_family = p_model_family
    and emission.status = 'canonical'
    and emission.generated_at < fixture.date;
$$;

alter table public.fixture_goal_model_emissions enable row level security;

revoke all privileges on table public.fixture_goal_model_emissions
  from public, anon, authenticated;
revoke all privileges on sequence public.fixture_goal_model_emissions_id_seq
  from public, anon, authenticated;
grant all privileges on table public.fixture_goal_model_emissions to service_role;
grant all privileges on sequence public.fixture_goal_model_emissions_id_seq to service_role;

revoke all on function public.emit_fixture_goal_model_emission(integer, text, text, text, text, numeric, numeric, timestamp with time zone, timestamp with time zone)
  from public, anon, authenticated;
revoke all on function public.get_fixture_goal_model_canonical_emission(integer, text)
  from public, anon, authenticated;
grant execute on function public.emit_fixture_goal_model_emission(integer, text, text, text, text, numeric, numeric, timestamp with time zone, timestamp with time zone)
  to service_role;
grant execute on function public.get_fixture_goal_model_canonical_emission(integer, text)
  to service_role;

alter table public.fixture_goal_model_emissions owner to postgres;
alter function public.fixture_goal_model_emissions_validate_canonical_pre_match() owner to postgres;
alter function public.fixture_goal_model_emissions_enforce_payload_immutability() owner to postgres;
alter function public.fixture_goal_model_emissions_assert_lifecycle_integrity() owner to postgres;
alter function public.emit_fixture_goal_model_emission(integer, text, text, text, text, numeric, numeric, timestamp with time zone, timestamp with time zone) owner to postgres;
alter function public.get_fixture_goal_model_canonical_emission(integer, text) owner to postgres;

commit;
