# WinAlyze Project Release Audit

## 2026-08-23 repository audit

- Audited revision: `434e0ef25f01e6c732a4c215c8dad372c13ee695` on `codex/expo-57-security-upgrade`.
- Codex Security scan: `7cc303ca-07e9-44b4-ad7f-7793b3fb71c2`.
- Security outcome: one high, five medium, and one low finding.
- Release verdict: not production-ready until database history, security boundaries, authentication, CI, routing, native-device gates, and repository hygiene are remediated and revalidated.

## Remediation order

1. Prediction-pipeline database access and Supabase migration-history reconciliation.
2. Auth callback, logout, account-deletion, and WinAI entitlement boundaries.
3. CI false-green paths, Node/Deno parity, and dependency advisories.
4. Expo route leakage, dead code, generated state, and unused asset cleanup.
5. Full regression, Codex Security rescan, hosted Supabase verification, and physical-device release smoke tests.

## Confirmed database drift

- Resolved on 2026-08-24 through `BUNDLE-57`: the 91 hosted versions are preserved as active no-op markers, exact hosted SQL and the previous local chain are archived, and version `20260822165712` is the supported schema-only replay baseline.
- The baseline was captured twice before deployment with identical SHA-256 `caf0e346d42b9e23c08aaeb51b6ee6fb9532aa32d0706da776c958167b518396` and contains no top-level row data or secret material.
- Fresh local reset now passes; hosted/local history is aligned at 94/94 versions and the final hosted dry-run is empty.

## Closed security findings

- `csf_bb7e909ed75095b31703dd24`: fixed for the tracked schema and hosted project. `anon` and `authenticated` now have no ACL entry or RLS policy on prediction emissions/settlements/calibrators; the hosted project already denied direct client writes before deployment, so historical-row integrity is not certified by this fix.
- `csf_b31aec8b22fd9774e09d0c3c`: fixed and dynamically verified. Anonymous calibrator access changed from HTTP 206 with one identifier to HTTP 401 / PostgreSQL `42501` with no row data.
- Required backend behavior remains: `service_role` retains CRUD on all three tables and the focused pgTAP suite passes 24/24 assertions.

## Database function contract validation

- Resolved on 2026-08-24 through `BUNDLE-58`: four runtime defects were reproduced and repaired in hosted migration `20260824215253` (`fixtures.sofascore_url`, two text/boolean mismatches, and the obsolete singular settlement table contract).
- A fresh local reset and 20-assertion function-contract pgTAP suite now pass. The hosted rollback-safe settlement probe also passed and proved that all temporary probe rows were removed.
- Database lint decreased from 11 to 7 errors. The seven remaining diagnostics all concern function-local temporary relations; every reported function was invoked successfully through rollback-safe tests, so they are classified as `plpgsql_check` analyzer limitations rather than runtime failures.
- Codex Security diff scan `eeaf4c9f-c3bd-4b7b-8864-017d3cd19612` completed with full changed-source coverage and zero findings. Direct `anon` role probes confirmed the repaired mutable RPCs remain blocked by invoker-rights table/function boundaries.
- Residual hardening: three mutable legacy RPCs still carry inherited `PUBLIC`/`anon`/`authenticated` EXECUTE grants even though their current invoker-rights dependencies deny client execution. Remove those unnecessary grants in a separate caller-validated ACL bundle to prevent future privilege drift.

## Mutable internal RPC execute hardening

- Resolved on 2026-08-24 through `BUNDLE-59`: the caller inventory expanded the three known RPCs to 35 explicit internal mutable routine signatures with inherited client EXECUTE.
- No application, Edge Function, script, SQL-function, or hosted cron caller requires a client role for any target. Four targets are trigger functions; all four trigger bindings remain active independently of direct function EXECUTE.
- Hosted state now has zero EXECUTE grants for `PUBLIC`, `anon`, or `authenticated` across all 35 targets, while `service_role` and `postgres` retain 35/35 and every function remains SECURITY INVOKER.
- Anonymous PostgREST probes now reject the calibration, settlement, and settlement-sync RPCs with HTTP 401 / PostgreSQL `42501`; the generic upsert helper is absent from the callable schema cache for the anonymous role (HTTP 404 / `PGRST202`).
- Codex Security diff scan `82d9c9e0-0c3c-407e-86fd-8824baf2752c` completed with full changed-source coverage and zero findings.

## Current remediation bundle

- Completed: `BUNDLE-56 Prediction Pipeline Access Hardening`.
- Completed: `BUNDLE-57 Supabase Production Baseline`.
- Completed: `BUNDLE-58 Database Function Contract Validation`.
- Completed: `BUNDLE-59 Mutable Internal RPC Execute Hardening`.
- Next recommended security bundle: continue the outstanding authentication/entitlement findings before enabling production database deployment automation.
