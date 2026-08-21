# Test Taxonomy

This repo keeps release-gating tests module-first and colocated with the module they verify.

## Defaults for new work

- Use `npm run module:list` to inspect the supported focused-module names.
- Run focused verification only through `npm run module:{lint,typecheck,test,verify} -- <module>`.
- Put new module tests under `src/modules/<area>/<feature>/__tests__/`.
- Keep thin route wrappers under `app/**` out of the test taxonomy unless a bundle explicitly requires route-level coverage.
- Use `.test.ts` or `.test.tsx` as the default suffix for new unit and UI tests.
- Use `.int.test.ts` or `.int.test.tsx` when a Jest test exercises multiple collaborators inside the same module and is intentionally broader than a unit test.
- Use `.spec.ts` or `.spec.tsx` only when extending a module that already predominantly uses `.spec` naming, so we avoid churn without creating fresh drift.
- Keep snapshots paired with a named Jest test file and store generated snapshots under `__snapshots__/`.

## Legacy layouts that remain supported

- Existing `tests/` folders remain supported for older modules such as `team/overview`, `team/matches`, and `team/roster`; do not mass-rename them during routine work.
- Existing nested folders like `__tests__/unit/` remain supported when they separate release-gating unit/UI coverage from excluded legacy suites.
- Mixed `.test` and `.spec` naming already present in older modules is tolerated; normalize only when a bundle explicitly expands scope.
- If an existing module has Jest files that are currently non-runnable for reasons outside the active bundle, record a temporary `testExemption` rationale in `scripts/module-runner.js` instead of silently skipping the module or narrowing coverage ad hoc.
- Root `tsconfig.module-*.json` files are now reserved for the smaller subset of module scopes that existing GitHub workflows still reference directly; other focused typecheck scopes should live in `scripts/module-runner.js` instead of adding new root tsconfig sprawl by default.

## Release smoke policy

- The repository has no automated functional E2E release gate and no dedicated
  seeded Supabase test project.
- Release candidates are validated with a documented manual smoke pass on the
  exact TestFlight and Google Play internal artifacts before store review.
- The smoke pass covers cold start, auth/session flows, primary data screens,
  deep links, account settings/deletion, and production crash reporting.
- Maestro flows under `.maestro/performance/` pilot performance measurements;
  they are not proof of functional release readiness.
- Older Detox, E2E, P0, seed, roadmap, bundle, and status references are
  historical and must not be treated as active tooling or release policy.

## Coverage profiles

- `JEST_COVERAGE_SCOPE=<module-path>` is reserved for module-runner smoke and module verification.
- `JEST_COVERAGE_PROFILE=full-ci` is reserved for repo-wide CI coverage across the module scopes currently registered in `scripts/module-runner.js`.
