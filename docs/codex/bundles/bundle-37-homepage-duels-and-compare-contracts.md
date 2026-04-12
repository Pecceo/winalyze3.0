# BUNDLE-37 Homepage Duels And Compare Contracts

## Findings

- duels fixtures and tests are still mismatched with the current `shortCode` contract
- `useLeaguesAndTeams.spec.tsx` still carries type drift in the current baseline
- the pre-match compare screen/tests are still misaligned around the `Valori Attesi` rendering path
- touched duels/compare files still carry warning debt that should be closed while the cluster is open

## Goal

Close the homepage duels and upcoming-compare contract drift so the cluster is type-safe, its focused tests pass, and the touched files do not leave lint warnings behind.

## Allowed files

- `src/modules/homepage/duels/**/*`
- `src/modules/match/upcoming/compare/**/*`
- targeted tests under those paths
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- homepage shell/navigation work already assigned to `BUNDLE-35`
- upcoming officials or combined-formations work reserved for `BUNDLE-38`
- fake fallback UI added only to satisfy the tests
- unrelated team/player/overview modules

## Expected outcomes

1. Duels fixtures and test data reflect the current `shortCode` contract.
2. `useLeaguesAndTeams.spec.tsx` is correctly typed against the current hook surface.
3. The pre-match compare rendering path and its tests agree on when and where `Valori Attesi` should appear.
4. The touched duels/compare files are left lint-clean within bundle scope.
5. The focused duels/compare suites pass and the cluster stops contributing to global typecheck failures.

## Non-goals

- redesigning compare UX
- altering business logic beyond the contract mismatches exposed by the current tests
- sweeping homepage warnings outside the touched files
- changing Supabase bootstrap behavior

## Validation

- run focused lint on touched files under `src/modules/homepage/duels` and `src/modules/match/upcoming/compare`
- run `src/modules/homepage/duels/__tests__/DuelsTeamsScreen.test.tsx`
- run `src/modules/homepage/duels/__tests__/useLeaguesAndTeams.spec.tsx`
- run `src/modules/match/upcoming/compare/__tests__/useCompareFlow.test.tsx`
- run `src/modules/match/upcoming/compare/__tests__/PreMatchCompareScreen.test.tsx`
- run `npm run typecheck -- --pretty false`

## Completion rule

This bundle is complete only when the duels/compare cluster is type-safe, the focused suites pass, and no touched file is left with lint debt.
