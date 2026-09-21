-- Migration: create plans table (public)
-- Date: 2025-11-09

create table if not exists public.plans (
  id text primary key,
  name text not null,
  description text not null default ''::text,
  features text[] not null default '{}'::text[],
  button_text text not null default 'Scegli',
  popular boolean not null default false,
  color text null,
  checkout_enabled boolean not null default true,
  price_cents integer null,
  currency text null,
  interval text not null default 'month' check (interval in ('month','year')),
  rank integer null,
  price text null,
  period text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Updated_at trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_plans_updated_at on public.plans;
create trigger trg_plans_updated_at
before update on public.plans
for each row execute function public.set_updated_at();

-- Enable RLS and allow read-only access
alter table public.plans enable row level security;

drop policy if exists "Plans read for anon" on public.plans;
create policy "Plans read for anon"
  on public.plans for select
  to anon, authenticated
  using (true);

-- Helpful index for ordering by rank then price
create index if not exists idx_plans_rank on public.plans (rank asc);