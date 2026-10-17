-- Migration: remove avatar_url from profiles
-- Date: 2025-11-10

alter table public.profiles
  drop column if exists avatar_url;

create or replace function public.handle_new_user()
returns trigger as $$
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
    coalesce(new.raw_user_meta_data->>'plan_id', 'bronze'),
    coalesce(new.raw_user_meta_data->>'locale', 'it')
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;
