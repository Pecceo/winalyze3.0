# BUNDLE-57 Supabase Production Baseline

## Findings

- The hosted project has 91 recorded migrations that are absent or versioned differently in the repository.
- The repository migration chain cannot recreate a database from scratch; it fails before the domain tables exist.
- A schema-only production dump is required as the supported replay floor before database changes can be deployed safely.

## Goals

- Preserve both the previous local migration sources and the exact SQL recovered from hosted migration history.
- Replace the broken active replay chain with historical no-op markers plus one schema-only production baseline.
- Restore deterministic local reset and keep hosted migration versions aligned without replaying the baseline against production.
- Restore the non-sensitive `plans` reference rows needed by fresh environments.

## Allowed files

- `supabase/migrations/**`
- `supabase/migrations_legacy/**`
- `supabase/roles.sql`
- `.gitignore` for Supabase CLI local branch-state only
- `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`
- `docs/codex/bundles/bundle-57-supabase-production-baseline.md`
- append-only entries in `docs/codex/status.md` and `docs/codex/plan.md`

## Non-goals

- Dumping or committing production application data.
- Copying Vault secret values, user data, or database passwords.
- Automatically creating environment-specific Vault secrets or cron jobs.
- Replaying the historical remote SQL after the consolidated baseline.
- Fixing pre-existing database-linter findings unrelated to baseline replay.

## Validation

1. Record SHA-256 hashes for the read-only roles, schema, and migration-history backups.
2. Confirm the schema-only baseline contains no top-level row `INSERT`/`COPY` or password material (DML inside stored-function bodies is expected schema source).
3. Run `npx supabase db reset --local --no-seed` from the repository.
4. Run the prediction-pipeline pgTAP regression test.
5. Run `npx supabase db lint --local` and classify pre-existing findings.
6. Run hosted `migration list` and `db push --dry-run` before every production write.
7. Mark only the consolidated baseline version as already applied; do not remove the 91 hosted history rows.
8. After deployment, verify hosted history, privileges, policies, and anonymous REST denial.

## Recovery

- The baseline-history repair is reversible with `supabase migration repair 20260822165712 --status reverted`.
- Exact hosted history SQL and the prior local migrations remain preserved under `supabase/migrations_legacy/`.
- A schema-only hosted dump and history JSON remain in ignored `.tmp/` with recorded hashes for this operation.

## Stop conditions

- Stop before schema deployment if local reset or pgTAP fails.
- Stop if the dry-run contains anything other than the reference-data seed and the approved prediction hardening migration after baseline reconciliation.
- Stop if the hosted schema changes between backup and deployment.
- Stop if a required secret value would have to be committed or printed.

## Outcome — 2026-08-24

- Status: completed locally and on hosted migration history.
- Preserved: 64 previous local migrations and exact SQL for all 91 hosted history rows.
- Active replay: 91 timestamp markers, schema baseline `20260822165712`, idempotent reference-plan seed `20260822165713`, then ordinary forward migrations.
- Backup hashes: roles `25873cec56a2cc6514e204f420231777f85c03da818caa7090cdcdfa89776ecd`; schema `caf0e346d42b9e23c08aaeb51b6ee6fb9532aa32d0706da776c958167b518396`; history JSON `2c9ebe82b4e4cddbfcc92f17ec445ccb75d56a5433b69482f0eed89554f4348c4`.
- Verification: two consecutive hosted schema dumps were byte-identical; repository reset passed; prediction access pgTAP passed 24/24; `bronze`, `silver`, and `gold` reference plans were restored locally; final hosted history is aligned at 94/94.
- Residual: database lint exposed 11 pre-existing stored-function errors, one warning, and ten extra warnings. They are separately tracked and are not hidden by this baseline.
