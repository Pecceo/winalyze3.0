-- Restrict prediction evaluation state and calibrator artifacts to trusted
-- backend identities. These tables are shared pipeline state, not user-owned
-- application data, so authentication alone must never authorize access.

alter table public.prediction_emissions enable row level security;
alter table public.prediction_settlements enable row level security;
alter table public.prediction_calibrators enable row level security;

-- Remove every historical client policy, including policies created under
-- names that predate the current tracked migrations. The service role bypasses
-- RLS and retains explicit table privileges below.
do $$
declare
  policy_record record;
begin
  for policy_record in
    select tablename, policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename in (
        'prediction_emissions',
        'prediction_settlements',
        'prediction_calibrators'
      )
  loop
    execute format(
      'drop policy %I on public.%I',
      policy_record.policyname,
      policy_record.tablename
    );
  end loop;
end
$$;

revoke all privileges on table
  public.prediction_emissions,
  public.prediction_settlements,
  public.prediction_calibrators
from public, anon, authenticated;

revoke all privileges on sequence
  public.prediction_emissions_id_seq,
  public.prediction_settlements_id_seq,
  public.prediction_calibrators_id_seq
from public, anon, authenticated;

grant all privileges on table
  public.prediction_emissions,
  public.prediction_settlements,
  public.prediction_calibrators
to service_role;

grant all privileges on sequence
  public.prediction_emissions_id_seq,
  public.prediction_settlements_id_seq,
  public.prediction_calibrators_id_seq
to service_role;
