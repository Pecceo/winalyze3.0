-- File: supabase/migrations/20260213_0001_predictions_eval.sql
-- Description: Prediction evaluation schema (emissions, settlements, calibrators, optional odds snapshots).

create table if not exists public.prediction_emissions (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  fixture_id integer not null,
  card_id text not null,
  scope text not null,
  market_key text not null,
  entity_id integer not null,
  team_id integer null,
  side text null,
  direction text not null,
  line numeric not null,
  expected numeric not null,
  prob numeric not null check (prob >= 0 and prob <= 1),
  confidence numeric not null check (confidence >= 0 and confidence <= 100),
  odds_decimal numeric null,
  meta jsonb null
);

create index if not exists idx_prediction_emissions_fixture
  on public.prediction_emissions (fixture_id);

create index if not exists idx_prediction_emissions_market
  on public.prediction_emissions (scope, market_key);

create index if not exists idx_prediction_emissions_card
  on public.prediction_emissions (card_id);

create table if not exists public.prediction_settlements (
  id bigserial primary key,
  settled_at timestamptz not null default now(),
  fixture_id integer not null,
  emission_id bigint not null references public.prediction_emissions(id) on delete cascade,
  outcome text not null check (outcome in ('win', 'loss', 'void')),
  settled_value numeric null,
  profit_per_unit numeric null
);

create unique index if not exists uq_prediction_settlements_emission
  on public.prediction_settlements (emission_id);

create index if not exists idx_prediction_settlements_fixture
  on public.prediction_settlements (fixture_id);

create table if not exists public.prediction_calibrators (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  scope text not null,
  market_key text not null,
  kind text not null check (kind in ('isotonic', 'platt')),
  model jsonb not null,
  trained_from date not null,
  trained_to date not null,
  sample_size integer not null,
  brier_before numeric null,
  brier_after numeric null,
  constraint chk_prediction_calibrators_trained_dates check (trained_to >= trained_from),
  constraint chk_prediction_calibrators_sample_size check (sample_size > 0)
);

create unique index if not exists uq_prediction_calibrators_latest
  on public.prediction_calibrators (scope, market_key, trained_to);

create table if not exists public.odds_snapshots (
  id bigserial primary key,
  captured_at timestamptz not null default now(),
  fixture_id integer not null,
  scope text not null,
  market_key text not null,
  entity_id integer not null,
  direction text not null,
  line numeric not null,
  odds_decimal numeric not null,
  book text null,
  raw jsonb null
);

create index if not exists idx_odds_snapshots_fixture
  on public.odds_snapshots (fixture_id);
