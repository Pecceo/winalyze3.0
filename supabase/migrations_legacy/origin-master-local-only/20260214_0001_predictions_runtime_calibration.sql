-- File: supabase/migrations/20260214_0001_predictions_runtime_calibration.sql
-- Description: Extend prediction_emissions with raw/calibrated probabilities and calibrator link.

alter table if exists public.prediction_emissions
  add column if not exists prob_raw numeric;

alter table if exists public.prediction_emissions
  add column if not exists prob_cal numeric;

alter table if exists public.prediction_emissions
  add column if not exists calibrator_id bigint null;

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'prediction_emissions'
  )
  and exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name = 'prediction_calibrators'
  )
  and not exists (
    select 1
    from pg_constraint c
    join pg_namespace n on n.oid = c.connamespace
    where c.conname = 'prediction_emissions_calibrator_id_fkey'
      and n.nspname = 'public'
  ) then
    alter table public.prediction_emissions
      add constraint prediction_emissions_calibrator_id_fkey
      foreign key (calibrator_id)
      references public.prediction_calibrators(id)
      on delete set null;
  end if;
end
$$;

update public.prediction_emissions
set
  prob_raw = coalesce(prob_raw, prob),
  prob_cal = coalesce(prob_cal, prob)
where prob_raw is null or prob_cal is null;

create index if not exists idx_prediction_calibrators_lookup
  on public.prediction_calibrators (scope, market_key, trained_to desc, created_at desc);
