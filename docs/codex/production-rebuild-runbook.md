# Production Aggregate Rebuild Runbook

> This runbook is a future operational procedure. It does not authorize a
> production deployment, rebuild, refresh, or backfill by itself.

## Prerequisites

1. Deploy the canonical-final-status migrations through the approved database
   release process, including `20260903153136_align_full_rebuild_final_fixture_statuses.sql`.
2. Confirm the target migration history contains those versions and that the
   runtime definitions of `rebuild_all_stats()` and
   `rebuild_team_stats_for_league_season(integer,integer)` normalize fixture
   status with `upper(btrim(...))` and accept `FT`, `AET`, `PEN`, `FTP`, and
   `FT*` aliases.
3. Capture a recoverable pre-rebuild snapshot of the affected aggregate rows
   and record the migration version, operator, start time, and target scope.
4. Ensure no concurrent maintenance or ingestion procedure will overwrite the
   target aggregate scope during the rebuild window.

## Controlled rebuild

1. Use the approved privileged maintenance channel; never invoke maintenance
   RPCs from a client application.
2. Execute `public.rebuild_all_stats()` once and retain its returned context,
   team, and player rebuild counts in the operation record.
3. Do not run `refresh_player_per90_stats()` as an additional rebuild step:
   it delegates to `rebuild_all_stats()` and would duplicate the operation.

## Post-checks

1. Compare sampled player/team aggregates with the canonical-final fixture set,
   including a `PEN` and an `FT_PEN` fixture when available.
2. Confirm non-final `NS` and `LIVE` fixtures do not contribute.
3. Compare aggregate counts and selected totals against the pre-rebuild
   snapshot and investigate unexpected deltas before declaring success.
4. Record the final result and release decision; run application smoke tests
   only after the database checks pass.

## Recovery

If post-checks fail, stop subsequent maintenance, preserve the operation
record, and recover affected aggregate rows from the approved pre-rebuild
snapshot or apply a targeted forward corrective migration. Do not restore the
legacy FT/AET/FTP predicate as a workaround.
