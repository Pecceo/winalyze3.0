# Archived Supabase migrations

The supported replay floor is supabase/migrations/20260822165712_production_schema_baseline.sql.

- local-pre-production-baseline/ preserves the previous repository chain. It was incomplete and failed on a fresh reset, so it is not executed by the Supabase CLI.
- remote-production-history/ preserves the exact SQL recovered read-only from the hosted migration history. It includes the 91-row baseline captured on 2026-08-24 and any later hosted payload recovered after detecting source-control drift.
- Matching files in supabase/migrations/ are intentional no-op markers. Supabase compares migration timestamps, so the markers preserve hosted/local version alignment without replaying historical patches on top of the consolidated current-state baseline.

Do not move archived SQL back into the active migration directory. New schema changes must use timestamps later than the baseline and must pass a fresh local reset before deployment.
