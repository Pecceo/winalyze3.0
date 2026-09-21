# BUNDLE-59 Mutable Internal RPC Execute Hardening

## Findings

- Thirty-five `public` schema routines with direct or delegated write behavior retain EXECUTE for `PUBLIC`, `anon`, and `authenticated`.
- Repository-wide caller search found no application, Edge Function, or script caller outside generated types, migrations, documentation, and database tests.
- Hosted `cron.job` contains no command referencing any target routine; four targets are trigger functions and remain bound to their tables independently of direct client EXECUTE.
- All targets are SECURITY INVOKER today, so current underlying table/function ACLs block several calls. Keeping the unused function grants nevertheless creates an unnecessary attack surface and a future privilege-drift hazard.

## Goals

- Revoke direct EXECUTE from `PUBLIC`, `anon`, and `authenticated` for the explicit 35-signature inventory.
- Preserve service-role and owner execution and preserve all trigger bindings.
- Add regression coverage that fails if a client grant returns or a trusted backend grant disappears.
- Deploy only after clean reset, all database tests, caller evidence, hosted dry-run, and rollback preparation.

## Allowed files

- `supabase/migrations/20260824221343_mutable_internal_rpc_execute_hardening.sql`
- `supabase/tests/database/mutable_internal_rpc_execute_hardening.test.sql`
- `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`
- `docs/codex/bundles/bundle-59-mutable-internal-rpc-execute-hardening.md`
- append-only entries in `docs/codex/status.md` and `docs/codex/plan.md`

## Non-goals

- Changing function bodies, owners, signatures, volatility, or security mode.
- Revoking any read-only app RPC or authenticated WinAI contract.
- Changing table/view ACLs, RLS policies, default privileges, cron jobs, or triggers.
- Treating generated Supabase type declarations as runtime callers.

## Validation

1. Inventory exact signatures, current ACLs/security modes, repository callers, function callers, trigger bindings, and hosted cron references.
2. Apply only static full-signature REVOKE statements guarded by in-transaction pre/postconditions.
3. Run a fresh local reset and all three database pgTAP suites.
4. Confirm direct `anon`/`authenticated` execution is denied at the function boundary and service-role execution remains granted.
5. Run local lint, Codex Security diff review, hosted dry-run, and deploy only this migration.
6. Verify hosted ACL counts, trigger bindings, migration alignment, and empty final dry-run.

## Recovery

- Before deployment, capture exact pre-change ACLs and generate an explicit 35-signature rollback grant file in ignored `.tmp/`.
- Do not infer grants during rollback; restore the captured `PUBLIC`, `anon`, and `authenticated` EXECUTE state only.

## Stop conditions

- Stop if any supported app, Edge Function, script, function, or cron caller requires a client role.
- Stop if any target is SECURITY DEFINER or lacks service-role EXECUTE.
- Stop if trigger bindings or existing database contract tests change.

## Outcome — 2026-08-24

- Status: completed locally and deployed to hosted project `qxzlnjjzvljtdyewyjhb` as migration `20260824221343`.
- Caller evidence: no target reference exists in runtime app, Edge Function, or script code; no dynamic RPC resolves to a target; no other SQL function or hosted cron job calls a target. Four trigger functions retain all four bindings.
- Local verification: fresh reset passed; all database pgTAP suites passed (24/24, 20/20, and 8/8); representative `anon`/`authenticated` calls failed at the function boundary; lint remained at the classified 7 analyzer-only errors, 1 warning, and 10 extra warnings.
- Hosted verification: 35 routines, zero client-role EXECUTE grants, 35/35 service-role grants, 35/35 owner grants, 35/35 SECURITY INVOKER, and 4/4 trigger bindings. Anonymous REST denies the three repaired mutable RPCs with HTTP 401 / `42501`; the generic upsert helper is not exposed to `anon` (HTTP 404 / `PGRST202`).
- Migration state: hosted/local history is aligned at 96/96 and the final hosted dry-run is empty.
- Security verification: Codex Security diff scan `82d9c9e0-0c3c-407e-86fd-8824baf2752c` completed with full changed-source coverage and zero findings.
- Recovery: hosted pre-change ACL capture SHA-256 `f8281279068c03cc6d57d8164db0810541db9563a5cbb20e89adedbcbdd4ba13`; explicit rollback SQL SHA-256 `16d92f538904cab0e14fa02448d46feeb02b2a1719ed300d7b5bd44b8853f1c1`. The 35 rollback grants were parsed successfully inside a rolled-back local transaction.
