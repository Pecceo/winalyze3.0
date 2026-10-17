-- Migration: enforce tracked RLS coverage for app-exposed tables
-- Date: 2026-03-31
--
-- Notes:
-- - Preserve current read semantics for the sports dataset by keeping read-only
--   access explicit for anon/authenticated roles where the mobile app already
--   consumes the tables.
-- - Keep `public.profiles` under the existing owner-scoped policies from the
--   dedicated profiles migration.
-- - Prediction persistence tables are shared runtime data today and have no
--   owner column, so the narrowest tracked contract we can enforce without
--   inventing backend capabilities is authenticated read/insert/update only.

do $$
declare
  target_table text;
  public_read_tables text[] := array[
    'ballcoordinates',
    'countries',
    'events',
    'fixtures',
    'frequent_lineups',
    'league_colors',
    'league_teams',
    'leagues',
    'lineups',
    'match_statistics',
    'player_away_stats',
    'player_away_stats_per90',
    'player_general_stats',
    'player_general_stats_per90',
    'player_home_stats',
    'player_home_stats_per90',
    'player_stats_match',
    'players',
    'premium_odds',
    'prediction_calibrators',
    'referees',
    'sidelined',
    'standings',
    'team_away_stats',
    'team_coaches',
    'team_general_stats',
    'team_home_stats',
    'team_last10_away_stats',
    'team_last10_home_stats',
    'team_last5_away_stats',
    'team_last5_home_stats',
    'teams',
    'type'
  ];
begin
  foreach target_table in array public_read_tables loop
    if exists (
      select 1
      from information_schema.tables
      where table_schema = 'public'
        and information_schema.tables.table_name = target_table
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
  authenticated_write_tables text[] := array[
    'prediction_emissions',
    'prediction_settlements'
  ];
begin
  foreach target_table in array authenticated_write_tables loop
    if exists (
      select 1
      from information_schema.tables
      where table_schema = 'public'
        and information_schema.tables.table_name = target_table
    ) then
      execute format('alter table public.%I enable row level security', target_table);
      execute format('drop policy if exists "Access only for my user" on public.%I', target_table);
      execute format(
        'drop policy if exists %I on public.%I',
        format('%s_authenticated_select', target_table),
        target_table
      );
      execute format(
        'drop policy if exists %I on public.%I',
        format('%s_authenticated_insert', target_table),
        target_table
      );
      execute format(
        'drop policy if exists %I on public.%I',
        format('%s_authenticated_update', target_table),
        target_table
      );
      execute format(
        'create policy %I on public.%I for select to authenticated using (true)',
        format('%s_authenticated_select', target_table),
        target_table
      );
      execute format(
        'create policy %I on public.%I for insert to authenticated with check (true)',
        format('%s_authenticated_insert', target_table),
        target_table
      );
      execute format(
        'create policy %I on public.%I for update to authenticated using (true) with check (true)',
        format('%s_authenticated_update', target_table),
        target_table
      );
    end if;
  end loop;
end
$$;
