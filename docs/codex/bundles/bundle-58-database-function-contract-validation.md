# BUNDLE-58 Database Function Contract Validation

## Findings

`supabase db lint --local` reports 11 errors against the hosted-schema baseline:

- missing temporary relations in `enqueue_due_match_overviews`, `fn_rebuild_calibration_run`, `fn_rebuild_team_elo`, three calibration rebuild variants, and `upsert_prediction_emissions_stats_v24`;
- missing `fixtures.sofascore_url` in `get_match_ai_context`;
- text/boolean operator mismatches in `refresh_prediction_calibration_buckets` and `sync_prediction_ai_settlement_from_emissions`;
- missing singular table `prediction_settlement` in `settle_prediction_emissions_for_fixture`.

## Goals

- Dynamically distinguish real runtime defects from `plpgsql_check` limitations around function-local temporary tables.
- Repair every confirmed contract defect with one forward-only migration.
- Add focused database regression tests for corrected behavior and retained access contracts.
- Reduce database lint errors without hiding or disabling the linter.

## Allowed files

- `supabase/migrations/20260824215253_database_function_contract_repairs.sql`
- `supabase/tests/database/database_function_contracts.test.sql`
- `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`
- `docs/codex/bundles/bundle-58-database-function-contract-validation.md`
- append-only entries in `docs/codex/status.md` and `docs/codex/plan.md`

## Non-goals

- Deleting prediction history or calibration data.
- Redesigning prediction models, match-overview scheduling, or Elo algorithms.
- Treating a static-linter warning as a runtime defect without a discriminating test.
- Suppressing linter output globally.
- Deploying before fresh reset, focused pgTAP, dry-run, and rollback preparation pass.

## Validation

1. Capture each affected function definition, signature, owner, security mode, grants, callers, and dependent table types.
2. Invoke each function through a transaction or rollback-safe fixture where feasible; record exact runtime success/failure.
3. Add fixes only for reproduced defects or structurally certain invalid references.
4. Run `npx supabase db reset --local --no-seed`.
5. Run existing prediction access pgTAP plus `database_function_contracts.test.sql`.
6. Run `npx supabase db lint --local` and compare the error set with the recorded baseline.
7. Run hosted migration dry-run and deploy only the single approved forward migration.
8. Verify corrected hosted function definitions and non-destructive smoke behavior.

## Stop conditions

- Stop if a function cannot be exercised without destructive production data changes and local fixtures cannot model the contract.
- Stop if a proposed fix changes result signatures or external caller contracts without repository evidence.
- Stop if the migration touches application rows outside an explicitly rolled-back test transaction.

## Outcome — 2026-08-24

- Status: completed locally and deployed to hosted project `qxzlnjjzvljtdyewyjhb` as migration `20260824215253`.
- Classification: four genuine runtime defects repaired; seven temporary-table diagnostics retained and proven executable rather than suppressed.
- Local verification: clean database reset passed; prediction access pgTAP passed 24/24; function-contract pgTAP passed 20/20; lint decreased from 11 to 7 errors with no repaired defect remaining.
- Hosted verification: all four definitions preserve owner, invoker security mode, signatures, and ACLs; obsolete references/comparisons are absent; a rollback-safe fixture/emission probe settled `BTTS=yes` as `win` with profit `1.25` and left no rows behind; final migration dry-run is empty and history is aligned at 95/95.
- Security verification: Codex Security diff scan `eeaf4c9f-c3bd-4b7b-8864-017d3cd19612` completed with full changed-source coverage and zero findings. `anon` probes confirmed the three mutable functions cannot cross their current table/function permission boundaries.
- Recovery: the four pre-deployment definitions are stored in ignored `.tmp/` as `bundle58-function-contract-rollback.sql`, SHA-256 `34f835e25ecc55765d9196a5dd05038d115c8324c90880e08480d8d547127f7f`; the rollback was parsed and executed successfully inside a rolled-back local transaction.
- Residual: inherited public EXECUTE grants on the three mutable legacy RPCs are unnecessary defense-in-depth debt. They were not changed here because this bundle preserved caller contracts; a separate caller-validated ACL migration should revoke them.
