alter table public.match_overview_generations
  add column if not exists finished_at timestamptz;
update public.match_overview_generations
set finished_at = case
  when status = 'published' then coalesce(published_at, now())
  else now()
end
where status in ('published', 'failed', 'superseded')
  and finished_at is null;
update public.match_overview_generations
set finished_at = null
where status in ('processing', 'validated');
create index if not exists match_overview_generations_resumable_idx
  on public.match_overview_generations (fixture_id, status, created_at, id)
  where status in ('processing', 'validated');
create index if not exists match_overview_generations_terminal_idx
  on public.match_overview_generations (fixture_id, finished_at desc, id desc)
  where status in ('published', 'failed', 'superseded');
create or replace function public.match_overview_generation_finished_at()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.status in ('published', 'failed', 'superseded') then
    new.finished_at := coalesce(new.finished_at, now());
  else
    new.finished_at := null;
  end if;
  return new;
end;
$$;
drop trigger if exists match_overview_generation_finished_at_trigger on public.match_overview_generations;
create trigger match_overview_generation_finished_at_trigger
before insert or update of status on public.match_overview_generations
for each row execute function public.match_overview_generation_finished_at();
create or replace function public.publish_match_overview_generation(
  p_generation_id bigint,
  p_content_mode text
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_generation public.match_overview_generations%rowtype;
  locale_count integer;
  distinct_locale_count integer;
  valid_locale_count integer;
begin
  select *
  into target_generation
  from public.match_overview_generations
  where id = p_generation_id
  for update;

  if not found then
    raise exception using
      errcode = 'P0001',
      message = 'match_overview.generation_not_found';
  end if;

  if target_generation.status not in ('processing', 'validated') then
    raise exception using
      errcode = 'P0001',
      message = 'match_overview.generation_not_publishable';
  end if;

  perform pg_advisory_xact_lock(target_generation.fixture_id::bigint);

  perform 1
  from public.match_overview_generations
  where fixture_id = target_generation.fixture_id
    and status = 'published'
  for update;

  select
    count(*),
    count(distinct locale),
    count(*) filter (where validation_status = 'valid')
  into locale_count, distinct_locale_count, valid_locale_count
  from public.match_overview_localizations
  where generation_id = target_generation.id;

  if locale_count <> 6 or distinct_locale_count <> 6 or valid_locale_count <> 6 then
    raise exception using
      errcode = 'P0001',
      message = 'match_overview.locale_set_incomplete';
  end if;

  update public.match_overview_generations
  set status = 'superseded',
      finished_at = now()
  where fixture_id = target_generation.fixture_id
    and status = 'published';

  update public.match_overview_generations
  set status = 'published',
      content_mode = p_content_mode,
      validated_at = coalesce(validated_at, now()),
      published_at = now(),
      finished_at = now()
  where id = target_generation.id;
end;
$$;
