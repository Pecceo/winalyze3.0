-- Migration: close residual public-table RLS gaps discovered during the BUNDLE-21 auth follow-up
-- Date: 2026-04-03
--
-- Notes:
-- - These tables are already consumed as read-only datasets by the mobile app, so
--   the tracked contract is explicit public read for anon/authenticated roles.
-- - Internal tables with no current mobile runtime usage should not remain broadly
--   exposed; enabling RLS with no anon/authenticated policies keeps them service-role only.

do $$
declare
  target_table text;
  public_read_tables text[] := array[
    'bookmakers',
    'coaches',
    'markets',
    'plans',
    'referee_statistics',
    'team_colors'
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
    'player_mapping_sofascore',
    'prediction_ai'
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
