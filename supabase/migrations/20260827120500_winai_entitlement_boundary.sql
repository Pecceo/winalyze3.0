-- Make WinAI entitlements server-owned and enforce them before privileged reads.

alter table public.profiles
  alter column plan_id set default 'bronze';

-- No trusted billing/subscription writer exists yet, so legacy non-Bronze rows
-- cannot be distinguished from values previously forged by a client. Never
-- destroy them silently: stop deployment and require an explicit entitlement
-- audit if such a row appears between preflight and migration execution.
do $$
begin
  if exists (
    select 1
    from public.profiles
    where plan_id <> 'bronze'
  ) then
    raise check_violation using
      message = 'winai:unverified_paid_entitlements_present',
      hint = 'Audit non-Bronze profiles before applying the entitlement boundary.';
  end if;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    username,
    birth_date,
    country_id,
    plan_id,
    locale
  )
  values (
    new.id,
    new.raw_user_meta_data->>'username',
    (new.raw_user_meta_data->>'birth_date')::date,
    (new.raw_user_meta_data->>'country_id')::int,
    'bronze',
    coalesce(new.raw_user_meta_data->>'locale', 'it')
  );
  return new;
end;
$$;

-- RLS limits rows, not columns. Remove the table-wide privileges first, then
-- grant only the profile fields that an authenticated owner may control.
revoke insert, update on table public.profiles from public, anon, authenticated;
grant insert (id, username, birth_date, country_id, locale)
  on table public.profiles to authenticated;
grant update (username, birth_date, country_id, locale)
  on table public.profiles to authenticated;

-- Preserve the established read-model implementations without duplicating
-- them, but move them behind a schema that client roles cannot use.
alter function public.get_winai_valuebets_page(integer, text, text)
  set schema private;
alter function public.get_winai_bankroll_bets_page(integer, text)
  set schema private;
alter function public.get_winai_dashboard_metrics()
  set schema private;
alter function public.get_winai_schedina_candidates(integer)
  set schema private;

revoke all on function private.get_winai_valuebets_page(integer, text, text)
  from public, anon, authenticated;
revoke all on function private.get_winai_bankroll_bets_page(integer, text)
  from public, anon, authenticated;
revoke all on function private.get_winai_dashboard_metrics()
  from public, anon, authenticated;
revoke all on function private.get_winai_schedina_candidates(integer)
  from public, anon, authenticated;

create or replace function private.require_winai_gold_entitlement()
returns void
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare
  caller_user_id uuid := auth.uid();
begin
  -- Supabase service-role JWTs are the only API-level administrative bypass.
  -- current_user is intentionally not used: these wrappers are SECURITY DEFINER.
  if auth.role() = 'service_role' then
    return;
  end if;

  if caller_user_id is null or not exists (
    select 1
    from public.profiles profile
    where profile.id = caller_user_id
      and profile.plan_id = 'gold'
  ) then
    raise insufficient_privilege using
      message = 'winai:gold_entitlement_required';
  end if;
end;
$$;

revoke all on function private.require_winai_gold_entitlement()
  from public, anon, authenticated;

create or replace function public.get_winai_valuebets_page(
  limit_count integer default 100,
  cursor text default null,
  outcome_filter text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  perform private.require_winai_gold_entitlement();
  return private.get_winai_valuebets_page(limit_count, cursor, outcome_filter);
end;
$$;

create or replace function public.get_winai_bankroll_bets_page(
  limit_count integer default 100,
  cursor text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  perform private.require_winai_gold_entitlement();
  return private.get_winai_bankroll_bets_page(limit_count, cursor);
end;
$$;

create or replace function public.get_winai_dashboard_metrics()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  perform private.require_winai_gold_entitlement();
  return private.get_winai_dashboard_metrics();
end;
$$;

create or replace function public.get_winai_schedina_candidates(
  limit_count integer default 240
)
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  perform private.require_winai_gold_entitlement();
  return private.get_winai_schedina_candidates(limit_count);
end;
$$;

revoke all on function public.get_winai_valuebets_page(integer, text, text)
  from public, anon;
revoke all on function public.get_winai_bankroll_bets_page(integer, text)
  from public, anon;
revoke all on function public.get_winai_dashboard_metrics()
  from public, anon;
revoke all on function public.get_winai_schedina_candidates(integer)
  from public, anon;

grant execute on function public.get_winai_valuebets_page(integer, text, text)
  to authenticated, service_role;
grant execute on function public.get_winai_bankroll_bets_page(integer, text)
  to authenticated, service_role;
grant execute on function public.get_winai_dashboard_metrics()
  to authenticated, service_role;
grant execute on function public.get_winai_schedina_candidates(integer)
  to authenticated, service_role;
