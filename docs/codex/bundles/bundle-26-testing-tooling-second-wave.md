# BUNDLE-26 Testing / Tooling Second Wave

## Findings

- AUD-0008
- AUD-0012
- AUD-0013
- AUD-0014

## Goal

Align local tooling, module verification, test taxonomy guidance, and full-CI coverage behavior with the current Jest/module-runner strategy, without reintroducing E2E or causing broad test-file churn.

## Allowed files

- `.vscode/tasks.json`
- `package.json`
- `package-lock.json`
- `jest.config.cjs`
- additional Jest config files only if directly required by the fix
- `scripts/module-runner.js`
- `scripts/module-alias.cjs`
- `scripts/verify-ci.cjs`
- `scripts/verify-ci-strict.cjs`
- `.github/workflows/ci.yml`
- testing/process docs under `docs/**` if directly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- feature/runtime files under `app/**` and `src/modules/**`
- Android/iOS native config
- Supabase SQL or remote config
- any reintroduction of Detox/E2E
- broad repository-wide test renaming unless the active bundle explicitly expands scope later

## Expected outcomes

1. `.vscode/tasks.json` no longer points at legacy or missing commands.
2. `module:verify` behavior is consistent for modules that already have test suites, including `homepage-account`.
3. The repo has a documented, forward-compatible taxonomy for unit/integration/spec/test naming instead of ad-hoc drift.
4. Full CI coverage is computed with a dedicated config/profile that reflects repo-wide intent rather than a single-scope default.
5. The remediation favors config/policy alignment first, not mass test movement.

## Non-goals

- writing new product tests unrelated to the gate mismatch
- redesigning the whole CI pipeline
- changing business logic in homepage/account/auth/leagues screens
- reviving any legacy E2E stack

## Validation

- inspect `.vscode/tasks.json` against actual available commands
- verify `homepage-account` test suites are included or deliberately exempted with documented rationale
- verify full-CI coverage config no longer reuses the scoped default by accident
- run the smallest local smoke commands that match the touched runner/CI config
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when local tasks, module verification, and the full-CI coverage path are internally consistent and the repo documents the intended test taxonomy going forward.
