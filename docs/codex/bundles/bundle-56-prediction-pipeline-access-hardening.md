# BUNDLE-56 Prediction Pipeline Access Hardening

## Findings

- `csf_bb7e909ed75095b31703dd24`: authenticated users can poison shared prediction evaluation data in the tracked schema.
- `csf_b31aec8b22fd9774e09d0c3c`: anonymous users can read calibrator model artifacts and training metrics.

## Goals

- Remove direct `anon` and `authenticated` access to `prediction_emissions`, `prediction_settlements`, and `prediction_calibrators`.
- Preserve service-role reads and writes used by backtesting and calibrator training.
- Add a database-level regression test for privileges and RLS policies.

## Allowed files

- `supabase/migrations/20260824184159_prediction_pipeline_client_access_hardening.sql`
- `supabase/tests/database/prediction_pipeline_client_access.test.sql`
- `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`
- `docs/codex/bundles/bundle-56-prediction-pipeline-access-hardening.md`
- append-only completion entries in `docs/codex/status.md` and `docs/codex/plan.md`

## Non-goals

- Renaming or repairing historical migration versions.
- Deploying to production before the local/remote migration histories are reconciled.
- Redesigning the external prediction ingestion pipeline.
- Certifying historical rows as unpoisoned.

## Validation

1. Reproduce anonymous calibrator access against the current hosted project without reading model data.
2. Run `npx supabase db reset` against the local stack.
3. Run `npx supabase test db supabase/tests/database/prediction_pipeline_client_access.test.sql`.
4. Run `npx supabase db lint --local`.
5. Verify the final SQL diff and confirm the service-role training contract remains intact.

## Stop conditions

- Stop before any production write if migration history is not reconciled.
- Stop if a tracked mobile caller requires direct client access to the restricted tables.
- Stop if the local database cannot apply the migration and the failure cannot be isolated safely.

## Outcome — 2026-08-24

- Status: completed and deployed to hosted project `qxzlnjjzvljtdyewyjhb` after BUNDLE-57 restored deterministic migration replay.
- Original anonymous trigger: HTTP 206 and one calibrator identifier before remediation.
- Post-deployment trigger: HTTP 401 / PostgreSQL `42501`, with no row data.
- Hosted invariants: zero client policies, zero `PUBLIC`/`anon`/`authenticated` ACL entries, RLS enabled on all three tables, and service-role CRUD preserved on all three tables.
- Verification: fresh repository reset passed; the focused pgTAP suite passed 24/24; hosted history is aligned and the final dry-run is empty.
- Limitation: the change closes access going forward but does not certify historical prediction rows as unpoisoned.
