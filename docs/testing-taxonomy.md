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

## E2E policy

- The old Detox/E2E attempt is legacy debt and must not be extended as-is.
- New E2E work must follow the explicit roadmap in `docs/codex/e2e-release-roadmap.md`.
- E2E suites stay outside `module-runner` verification and outside the full-CI Jest coverage profile.
- Prefer a fresh black-box release suite over colocated module E2E files unless a later bundle deliberately changes this policy.
- After `E2E-BUNDLE-01`, the repo must not expose Detox package scripts, Detox config, or colocated module `.e2e.test.js` files as a release gate.
- The current tool decision is Maestro for the new P0/P1 black-box suite under `.maestro/`, unless a later roadmap bundle explicitly reopens that decision.
- Older ADR, TODO, summary, or assistant-instruction references to Detox are historical after this reset and must not be used to recreate Detox scripts or flows without a new roadmap bundle.

## Coverage profiles

- `JEST_COVERAGE_SCOPE=<module-path>` is reserved for module-runner smoke and module verification.
- `JEST_COVERAGE_PROFILE=full-ci` is reserved for repo-wide CI coverage across the module scopes currently registered in `scripts/module-runner.js`.
