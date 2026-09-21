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

## Auth session resilience

- Resolved locally on 2026-08-24 through `BUNDLE-60`: logout now propagates Supabase sign-out errors, always attempts a verified purge of the configured session, PKCE-verifier, and split-user SecureStore keys, and rejects if reusable bounded local storage remains.
- SecureStore deletion failures are no longer swallowed. The explicit purge removes and reads back the main key, chunk manifest, and all 64 supported chunk slots for every configured Supabase Auth key.
- Confirmation and password-recovery callback parsing is now non-throwing and bounded for malformed percent encoding, URL length, part count, key/value length, protocol, and expected raw callback path. Both screens wait for initial URL resolution and keep invalid input in the error state without installing a session.
- Focused auth/client tests pass 27/27; changed-file ESLint, formatting, and root TypeScript checks pass. The full Jest run reached 426 passing suites / 1865 passing tests and exposed two unrelated test files that reference valid migrations by obsolete timestamps; those references are the next isolated repair.
- Codex Security diff scan `55707cd3-330b-4ed1-90c7-a2ef6b04ca58` completed with all 12 changed source/test files reviewed and zero findings.
- Closed by this bundle: `csf_7eb6b6ce802d0fb5a14af927` (logout false success) and `csf_bea0117b5b4fedcc7eb275c0` (malformed percent-encoding crash).
- State at `BUNDLE-60` closure: the claimable `winalyze://` scheme was still not a verified origin. The subsequent `BUNDLE-61` work is recorded separately below so this historical checkpoint is not mistaken for the current boundary.

## Verified Auth links and PKCE checkpoints

- Historical `BUNDLE-61` checkpoint: the repository, domain, hosted Auth, and signed-artifact work emitted only the two exact `https://winalyze.it/auth/*` callbacks, exchanged bounded authorization codes through PKCE, and rejected URL bearer tokens and custom-scheme redirects. The live Apple/Android association files, hosted Supabase redirect allowlist, signed Android version code `22`, signed iOS build `24`, and internal-track submissions were verified as recorded in that bundle.
- Later operational state (2026-08-28): a real Android confirmation-email test reached `https://winalyze.it/auth/confirm/` in the browser and did not open the app. This is a confirmed release blocker, not a tap test that has merely not been run.
- Current repository state: the callback parser accepts only the exact `winalyze://auth/confirm?code=...` and `winalyze://auth/reset-password?code=...` handoff shapes in addition to the expected HTTPS origin and paths (with or without the trailing slash), while continuing to reject bearer-token fragments. This post-bundle behavior supersedes the original parser invariant without changing the historical `BUNDLE-61` record.
- Current release gate: the reviewed site handoff and a new Android closed-test build containing the parser have not been deployed or submitted. Until both are available and the device flow passes, `csf_c166ef05f8b2563da63e8de5` remains open end to end.

## Migration-baseline test reference repair

- Resolved locally on 2026-08-24: two static SQL-contract tests still opened pre-baseline migration timestamps that do not exist in the active chain.
- Both tests now extract the relevant `search_research_players` and `get_player_rank_facts` definitions from the supported production baseline `20260822165712`, so they validate the source replayed by a fresh database rather than an obsolete path or archived historical SQL.
- Focused result: 2 suites / 19 tests pass. Full Jest result: 428 suites / 1867 tests pass, with only the repository's one intentional skipped suite/test; all three snapshots pass.

## Current remediation bundle

- Completed: `BUNDLE-56 Prediction Pipeline Access Hardening`.
- Completed: `BUNDLE-57 Supabase Production Baseline`.
- Completed: `BUNDLE-58 Database Function Contract Validation`.
- Completed: `BUNDLE-59 Mutable Internal RPC Execute Hardening`.
- Completed: `BUNDLE-60 Auth Session Resilience`.
- Historical checkpoint: `BUNDLE-61 Verified Auth Links and PKCE` completed its recorded repository, domain, hosted Auth, signed-artifact, and internal-distribution work. A later real-device failure established a subsequent operational blocker described above.
- Completed: production-baseline static test-reference repair; the full Jest suite is green apart from one intentional skip.
- Next recommended security step: review and release the site handoff and a new Android closed-test build, then repeat the real-device Auth flow. Keep the finding open until that flow passes; afterward continue the WinAI entitlement findings before enabling production database deployment automation.
