# Supabase production deployment

## Decision

Database migrations are deployed by GitHub Actions, not by EAS.

- GitHub Actions owns schema validation and the production `supabase db push`.
- EAS owns mobile builds, updates, and store submissions.
- Keeping the two pipelines separate prevents an app build from changing the database implicitly and avoids duplicate or out-of-order database deployments.

## Why the production workflow is manual

The repository is private and its current GitHub plan does not expose protected-environment approvals or branch protection for this repository. An automatic deploy on every push to `master` would therefore be too easy to trigger accidentally.

The supported workflow is deliberately two-step:

1. Run **Supabase Production Database** on `master` with mode `dry-run`.
2. Review the exact pending migration list in the Actions log.
3. Run it again with mode `deploy` and confirmation `DEPLOY_PRODUCTION`.

Both modes first rebuild a clean local Postgres database, run all pgTAP tests, and fail on database-linter errors. The production job is serialized so two database deployments cannot overlap.

## GitHub configuration

Repository variable:

- `SUPABASE_PROJECT_ID`: the production project reference.
- `SUPABASE_ACCESS_TOKEN_EXPIRES_AT`: ISO date used to block expired credentials and warn during the final 14 days.

Repository secrets:

- `SUPABASE_ACCESS_TOKEN`: a scoped Supabase personal access token used by the CLI.
- `SUPABASE_DB_PASSWORD`: the current production database password.

Never place these values in a workflow file, `.env` committed to Git, an EAS public environment variable, or an issue/Actions log.

The current GitHub Actions token expires on **2026-11-25**. Rotate it before that date and update both `SUPABASE_ACCESS_TOKEN` and `SUPABASE_ACCESS_TOKEN_EXPIRES_AT` together.

## Validation workflow

**Supabase Database Validation** runs for relevant pull requests and pushes to `master`. It performs:

1. `supabase db start`
2. `supabase db reset --local --no-seed`
3. `supabase test db --local supabase/tests/database`
4. `supabase db lint --local --schema public --fail-on error`

This proves that the active migration chain can recreate a database and that its database regression tests pass without using production data.

### Temporary-table function contracts

`plpgsql_check` 2.7.11 cannot infer relation shapes from temporary tables that
are created inside a PL/pgSQL function. Affected functions therefore declare
the exact shapes with inline `PERFORM 'PRAGMA:table: ...'` statements, as
supported by that extension version. These declarations are static-analysis
metadata, not lint exclusions: the normal `supabase db lint` command still
checks every subsequent statement and still fails on every error.

Do not replace these declarations with dynamic SQL or a function-level disable.
When a temporary table changes, update its table pragma in the same forward-only
migration and extend the runtime pgTAP contract. The inline string form is
intentional because it has no runtime dependency on the lint extension.

## Recovery policy

Production migrations are forward-only. If a deployment succeeds but introduces a defect, create and validate a new corrective migration; do not edit an already-applied migration or delete its history row. For destructive changes, verify the applicable Supabase backup/PITR capability and write a tested rollback plan before deployment.

The workflow does not deploy Edge Functions or seed data. Those require separate, intentional release procedures.
