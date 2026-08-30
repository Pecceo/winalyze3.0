# Production-readiness status

Status date: 2026-08-28
Active branch: `codex/expo-57-security-upgrade`

Latest verified database-fix checkpoint: PR [#2](https://github.com/Pecceo/winalyze3.0/pull/2), commit `b8164789`.

## Safety boundary

- No new database migration has been applied permanently to production.
- Do not merge to `master`, deploy production migrations, or submit a public store release without an explicit action-time confirmation.
- EAS remains responsible for mobile builds and store submissions; GitHub Actions is responsible for database validation and the intentional Supabase production deployment.

## Completed and verified

- Android registration was repaired for birth-date confirmation and country selection/search.
- Android build 28 was submitted to the Google Play closed-test track.
- WinAI entitlement checks and dashboard resource bounds were implemented and regression-tested.
- The two hosted migration-history rows that were missing from source control were recovered into both the active chain and `supabase/migrations_legacy/remote-production-history/`.
- CI workflows now target the real default branch (`master`), use Node 22, pin third-party actions to immutable commits, and perform a frozen Deno check.
- Supabase CLI is pinned to `2.116.0`; the delete-account Edge Function has a committed Deno lockfile.
- The database validation and manual production workflows are documented in `SUPABASE_PRODUCTION_DEPLOYMENT.md`.
- Strict Supabase database validation now passes fresh migration replay, 28 database-function contract assertions, the full pgTAP directory, and `supabase db lint --local --schema public --fail-on error` without filtering or suppressing findings.
- The production database password and Supabase personal access token were rotated after accidental terminal-output exposure. The old token was revoked. Secret values are not stored in the repository.

Latest local evidence:

- `npm audit --audit-level=high`: zero vulnerabilities.
- ESLint: passed.
- TypeScript typecheck: passed.
- Jest: 434 suites passed, 1 skipped; 1,913 tests passed, 1 skipped.
- Focused coverage regression: passed and no longer tries to instrument `.d.ts` files.
- `actionlint`: passed.
- Frozen Deno typecheck: passed.
- `git diff --check`: passed.
- Repository secret-shape scan: no Supabase PAT or plaintext database-password pattern found.

## Read-only migration reconciliation (2026-08-28)

The concern that local migration files might only have been written for manual SQL
Editor execution was valid and required verification. It is **partly** confirmed,
but not in the broad form initially feared:

- Read-only GitHub run [#33200489684](https://github.com/Pecceo/winalyze3.0/actions/runs/33200489684) rebuilt the active chain locally, dumped only the `public` schema locally and remotely, and compared hosted migration history. It did not read or print credential values, inspect production data, deploy a migration, or modify the hosted schema.
- History has **98** versions on both sides, **2** local-only versions, and **0** hosted-only versions. The two local-only versions are exactly the WinAI migrations listed below.
- The separate GitHub Actions Supabase credentials therefore work for the approved read-only workflow. The local CLI's `401 Unauthorized` remains a separate, unusable local credential and is not evidence that GitHub's secret is bad.
- Of 188 public function names present in both schema dumps, 183 have equal normalized function bodies. The five substantive differences are all in the local-only entitlement migration: `handle_new_user` and the four `get_winai_*` page functions. All 51 hosted public policies match the reconstructed local policy definitions.
- The expected non-ACL schema differences are the two pending dashboard indexes and the `profiles.plan_id` default / entitlement-function changes. Do **not** apply a raw schema-diff artifact: the dump also includes environment-specific role grants, and a local Supabase bootstrap's ACL output is not a safe production migration plan.

Conclusion: there is no evidence of a large set of untracked hosted migration-history versions. There **is** a confirmed pending two-migration deployment boundary, and the raw dump comparison alone cannot authorize a production deployment. The source files do not apply themselves: any production deployment must still follow the manual GitHub dry-run and explicit deploy confirmation after the database-validation blocker is genuinely fixed.

That inventory was a point-in-time read-only snapshot. This branch subsequently added the
forward-only lint-contract migration listed below, so the reviewed source pending set is now
three migrations. This is a source-control conclusion, not a newly executed remote inventory;
no hosted migration or schema change was made while resolving the lint blocker.

## Pending database changes

Only these new WinAI migrations should be pending after hosted/local history alignment:

- `20260827120500_winai_entitlement_boundary.sql`
- `20260827133000_winai_dashboard_resource_bounds.sql`
- `20260828213000_plpgsql_temp_table_lint_contracts.sql`

They have been tested without committing a production change. Before deployment, GitHub Actions must independently rebuild the local database, run pgTAP, lint the schema, link production, list migration history, and perform `supabase db push --linked --dry-run`.

## Open issue

### Android release verification

`./gradlew :app:processReleaseResources` completed successfully when run with
`SENTRY_DISABLE_AUTO_UPLOAD=true` and `NODE_ENV=production`. The same local
release task fails without that opt-out because no local `SENTRY_AUTH_TOKEN`
is available for source-map upload. This is expected for a machine that does
not hold the token, but it does **not** verify that the separate EAS production
environment has a valid Sentry upload token. Do not create or disclose a token
to address this; verify it only during an authorized EAS production build.

The generated release manifest was inspected after that task. It contains only
`INTERNET`, biometric/fingerprint, vibration, network-state, and the Android
system dynamic-receiver permission; it does not include camera, microphone, or
storage permissions. Its deep-link filters match the intended HTTPS callbacks
and private `winalyze` scheme. The secure-store backup/data-extraction rules
resolved successfully from the Expo Secure Store dependency during resource
processing.

### Auth callback handoff blocker

This operational result post-dates the historical `BUNDLE-61` checkpoint and
supersedes its original callback-parser invariant and pending-device-test state.
The bundle document remains the record of that checkpoint, not the current
release status.

On 2026-08-28, a real Android confirmation-email test proved that the
Supabase verification link reaches `https://winalyze.it/auth/confirm/` in the
browser and does not open the app. This is a confirmed release blocker, not a
tester error. The HTTPS callback is reached as an HTTP redirect from the
Supabase link; Android does not re-run App Link resolution after that browser
redirect. The trailing slash also differs from the exact native callback path.

The required correction is a user-initiated handoff page on `winalyze.it`.
After Supabase has verified the email, that page must expose a button which
opens the app's registered `winalyze://auth/confirm?code=...` or
`winalyze://auth/reset-password?code=...` callback. The app accepts only the
exact callback shape and exchanges only the one-time PKCE code; it continues
to reject bearer-token fragments. This design follows Supabase's current
mobile PKCE guidance and avoids relying on a browser redirect to trigger an
Android App Link.

The source changes require two independently reviewed releases: the
`winalyze-site` handoff page must be deployed, and a new Android closed-test
build containing the callback parser must be installed. Neither has been
deployed or submitted yet. Re-run the first-tester smoke test only after both
are available; do not treat the existing build 28 result as a pass.

### Verified deep-link association documents

On 2026-08-28, both public association documents returned HTTP 200 with
`application/json`. Android `assetlinks.json` names package
`com.winalyze.app`; Apple `apple-app-site-association` names application ID
`6J535B35NZ.com.winalyze.app`; both restrict the supported paths to
`/auth/confirm` and `/auth/reset-password`, matching `app.json`. These
association files remain useful for direct verified links, but they cannot by
themselves cause Android to leave a browser after Supabase has redirected to
the HTTPS callback. The Android certificate fingerprint is published by the domain but has not been compared
with the Google Play app-signing certificate; that comparison remains a
manual console check before production release.

### Resolved database validation compatibility blocker

The blocker was resolved structurally in
`20260828213000_plpgsql_temp_table_lint_contracts.sql`. The seven affected
functions now carry 11 inline `PRAGMA:table` declarations describing their
function-local temporary relations. This capability is present in the
`plpgsql_check` 2.7.11 release used by the current Supabase Postgres image; it
does not require the newer `plpgsql_make_pragma` generator.

The declarations do not disable a function, hide a finding, replace the CLI
lint command, or move SQL into dynamic execution. They provide relation shapes
to the same static checker, which then validates the subsequent statements.
At runtime each declaration is only a constant `PERFORM`, so no extension
function is called and the Elo state machine, locking, transaction boundaries,
temporary-table isolation, and result signatures are unchanged. A generated
equivalence check confirmed that removing only the pragma statements reproduces
all seven previous function definitions exactly.

GitHub run
[#33204743141](https://github.com/Pecceo/winalyze3.0/actions/runs/33204743141)
passed a clean replay, the full database pgTAP directory, and the unchanged
`supabase db lint --local --schema public --fail-on error` command. No
production migration was applied.

The local Supabase CLI currently returns `401 Unauthorized` for management-API operations after the old token was revoked. This proves the locally stored CLI credential is not currently usable. The read-only GitHub reconciliation run succeeded, so the separately stored GitHub Actions secret and database password work for that workflow without exposing their values.

Do not create or replace a local token merely to remove this `401`. A new credential still requires a fresh action-time confirmation, and the production path remains the GitHub workflow.

## Recommended continuation order

1. Commit and push this checkpoint.
2. Open a pull request to `master` without merging it.
3. Wait for the ordinary CI and **Supabase Database Validation** workflows.
4. Repair any reproducible CI failure; do not suppress it.
5. Request confirmation before merging to `master`.
6. On `master`, run **Supabase Production Database** in `dry-run` mode.
7. Review and report the exact pending migration list.
8. Request a separate explicit confirmation before selecting `deploy` and entering `DEPLOY_PRODUCTION`.
9. Re-test registration with the first Google Play tester before inviting the remaining testers.
10. Complete Apple/App Store metadata and the final production audit after the registration test passes.
