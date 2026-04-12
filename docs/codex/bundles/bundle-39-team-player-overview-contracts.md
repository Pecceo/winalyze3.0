# BUNDLE-39 Team Player Overview Contracts

## Findings

- team/player overview code still has type drift around `competitionScope`, synopsis, roster, and statistics helpers
- several focused team/player tests are failing because their mocks and assertions no longer match the current runtime copy or data shape
- some overview/formations snapshots and accessibility labels are outdated against the desired runtime output
- the touched team/player files still need to exit bundle scope without lint debt

## Goal

Close the team/player/overview contract mismatches so the affected helpers, screens, and focused tests align with the current runtime behavior and the touched files are lint-clean.

## Allowed files

- `src/modules/team/**/*`
- `src/modules/player/**/*`
- `src/modules/leagues/referee/__tests__/useReferees.test.tsx` only if directly required by the same contract cleanup
- targeted tests directly covering the touched team/player/overview surfaces
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- auth/homepage/navigation cleanup
- Supabase schema/type generation work reserved for `BUNDLE-38`
- copy changes that invent new product language instead of matching the intended runtime output
- snapshot churn outside the touched team/player scope

## Expected outcomes

1. The touched team/player helpers and screens are typed against the current runtime contracts.
2. Tests that rely on `__setScenario` or similar mocks are updated without weakening the runtime client contract.
3. Copy assertions such as `Prossima partita` and `Insight statistici` are aligned with the intended runtime text.
4. Snapshot/accessibility coverage for formations and loading states reflects the desired current output.
5. The touched files are lint-clean within bundle scope.

## Non-goals

- redesigning the team/player experience
- changing unrelated referee runtime behavior
- broad snapshot rewrites outside the touched failing suites
- repo-wide lint warning cleanup

## Validation

- run the currently failing team/player/overview/formations suites in this cluster
- run focused lint on the touched team/player files
- run `npm run typecheck -- --pretty false`
- confirm the cluster no longer contributes to the remaining global failures

## Completion rule

This bundle is complete only when the touched team/player cluster is type-safe, the focused suites pass, and the updated snapshots/accessibility assertions represent the intended runtime output.
