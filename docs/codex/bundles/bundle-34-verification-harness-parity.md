# BUNDLE-34 Verification Harness Parity

## Findings

- incomplete Jest theme mock drifted from the runtime `baseTheme` / `buildAppTheme` contract
- `react-native-paper` test mock is missing the `Appbar` surface used by auth dialogs
- `AccountRoute` guard tests rely on dynamic `await import()` that is incompatible with the current Jest runtime
- `QueryState` tests still render raw text nodes in a React Native tree

## Goal

Realign the shared Jest harness with the current runtime theme and UI contracts so the focused homepage/auth/shared failures are caused by real product behavior instead of stale test infrastructure.

## Allowed files

- `jest.setup.ts`
- shared test helpers only if directly required by the harness fix
- `src/shared/ui/states/__tests__/QueryState.test.tsx`
- `src/modules/homepage/account/__tests__/AccountRoute.guard.spec.tsx`
- `src/modules/homepage/home/__tests__/**/*` only if directly required by the harness drift
- `src/modules/auth/__tests__/RegisterScreen.spec.tsx` only if directly required by the harness drift
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- homepage/auth/shared runtime components unless a test-only helper cannot be fixed any other way
- navigation/layout cleanup that belongs to `BUNDLE-35`
- auth surface typing changes that belong to `BUNDLE-36`
- broad Jest/tooling redesign outside the parity gap

## Expected outcomes

1. The shared theme mock is derived from the real runtime theme contract instead of a hand-maintained partial object.
2. The `react-native-paper` test mock covers the runtime pieces needed by the failing auth/homepage suites, including `Appbar.Header`, `Appbar.Action`, and `Appbar.Content`.
3. `AccountRoute` guard coverage uses static mocks or `require`-safe loading instead of dynamic `await import()`.
4. `QueryState` tests render valid React Native text nodes and stop triggering raw-text lint.
5. The targeted homepage/auth/shared suites cited by the baseline pass without weakening runtime behavior.

## Non-goals

- fixing navigation type errors
- changing signup runtime contracts
- sweeping repo-wide lint warnings
- closing match/team/player data issues

## Validation

- run focused lint on `jest.setup.ts` plus the touched test files
- run the currently failing homepage/home suites that depend on the shared harness
- run `src/modules/auth/__tests__/RegisterScreen.spec.tsx`
- run `src/modules/homepage/account/__tests__/AccountRoute.guard.spec.tsx`
- run `src/shared/ui/states/__tests__/QueryState.test.tsx`
- confirm the fixes come from harness parity, not from broad product-runtime changes

## Completion rule

This bundle is complete only when the targeted shared/auth/homepage suites pass with a harness that matches the current runtime contracts and the touched bundle files are lint-clean.
