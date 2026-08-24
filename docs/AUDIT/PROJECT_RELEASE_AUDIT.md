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

## Newly measured database debt

- `supabase db lint --local` exits successfully but reports 11 stored-function errors, one warning, and ten extra warnings from the hosted baseline.
- Several missing temporary-table reports may be static-analysis limitations, but `get_match_ai_context` references a missing `fixtures.sofascore_url`, two functions compare text with boolean, and `settle_prediction_emissions_for_fixture` references missing singular table `prediction_settlement`; these require targeted reproduction before classification.
- This lint debt is not caused by the ACL migration and remains a production-readiness blocker until triaged.

## Current remediation bundle

- Completed: `BUNDLE-56 Prediction Pipeline Access Hardening`.
- Completed: `BUNDLE-57 Supabase Production Baseline`.
- Next recommended database bundle: targeted validation and repair of the 11 `plpgsql_check` errors before automating production database deployment.
