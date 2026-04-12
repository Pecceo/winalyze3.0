# BUNDLE-41 Global Verification And Exit Cleanliness

## Findings

- baseline `npm run typecheck -- --pretty false` reports `73` errors across `35` files
- baseline `npm run lint` reports `17` errors and `366` warnings across `58` files
- baseline `npm run test:force` finishes with `17` failed suites, `20` failed tests, `336` passed suites, and `1` skipped suite
- baseline `npm run test` does not currently exit cleanly without additional forcing/diagnostics

## Goal

Close the final repo-wide gate so the real global verification trio finishes cleanly: typecheck green, lint green with zero warnings, and tests green with a normal process exit.

## Allowed files

- any repo file directly required to make `npm run typecheck`, `npm run lint`, and `npm run test` pass
- `jest.setup.ts` and test files only if needed to remove open handles or teardown leaks
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- new feature work
- lowering type safety or lint strictness to force a green gate
- relying on `test:force` as the final success criterion
- broad speculative refactors that are not tied to a measured failing global command

## Expected outcomes

1. `npm run typecheck` exits green.
2. `npm run lint` exits green with `0` warnings.
3. `npm run test` exits green without requiring `--forceExit`.
4. If tests still hang after all suites are green, the remaining open handles are identified with `npm run test:open-handles` and fixed at source.
5. The final repo state is ready to be handed off with a clean global verification summary.

## Non-goals

- adding new coverage that is unrelated to the measured failures
- keeping diagnostic-only scripts as the real release gate
- changing project tooling strategy outside what is required for clean exit behavior

## Validation

- run `npm run typecheck -- --pretty false`
- run `npm run lint`
- run `npm run test`
- if `npm run test` still hangs after suites pass, run `npm run test:open-handles` and close the remaining leak before rerunning the normal test command
- update `docs/codex/status.md` and `docs/codex/plan.md` only after this bundle is actually executed and completed

## Completion rule

This bundle is complete only when the real repo-wide commands `npm run typecheck`, `npm run lint`, and `npm run test` all finish green, with lint at zero warnings and the normal test command exiting cleanly on its own.
