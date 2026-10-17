-- Migration: enable explicit RLS across every remaining public table discovered in BUNDLE-22
-- Date: 2026-04-03
--
-- Notes:
-- - Sports dataset tables that are safe for mobile read access keep explicit
--   anon/authenticated select policies.
-- - Model, calibration, mapping, and pipeline-support tables are brought under
--   RLS with no anon/authenticated policies so they remain service-role only.

do $$
declare
  target_table text;
  public_read_tables text[] := array[
    'player_transfers',
    'referee_team_statistics',
    'seasons',
    'team_last10_general_stats',
    'team_last5_general_stats',
    'team_memberships'
  ];
begin
  foreach target_table in array public_read_tables loop
    if exists (
      select 1
      from information_schema.tables
      where table_schema = 'public'
        and table_name = target_table
    ) then
      execute format('alter table public.%I enable row level security', target_table);
      execute format('drop policy if exists "Allow public read access" on public.%I', target_table);
      execute format('drop policy if exists "Access only for my user" on public.%I', target_table);
      execute format(
        'drop policy if exists %I on public.%I',
        format('%s_public_read', target_table),
        target_table
      );
      execute format(
        'create policy %I on public.%I for select to anon, authenticated using (true)',
        format('%s_public_read', target_table),
        target_table
      );
    end if;
  end loop;
end
$$;

do $$
declare
  target_table text;
  restricted_tables text[] := array[
    'dispersion_factors',
    'model_params',
    'odds_snapshots',
    'prediction_calibration_buckets',
    'prediction_calibration_buckets_backup_20260326',
    'processed_fixtures',
    'team_mapping_sofascore'
  ];
begin
  foreach target_table in array restricted_tables loop
    if exists (
      select 1
      from information_schema.tables
      where table_schema = 'public'
        and table_name = target_table
    ) then
      execute format('alter table public.%I enable row level security', target_table);
      execute format('drop policy if exists "Allow public read access" on public.%I', target_table);
      execute format('drop policy if exists "Access only for my user" on public.%I', target_table);
      execute format(
        'drop policy if exists %I on public.%I',
        format('%s_public_read', target_table),
        target_table
      );
    end if;
  end loop;
end
$$;
