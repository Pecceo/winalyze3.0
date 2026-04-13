# BUNDLE-45 Root Layout And Effect Decomposition

## Findings

- `app/_layout.tsx` is currently `462` lines and owns bootstrap, splash control, auth gating, theme providers, routing decisions, biometric prompting, and the dev-time reanimated warning patch
- `app/_layout.tsx` alone contains `9` `useEffect` calls and still requires a file-level `eslint-disable import/order`
- the repo still contains `218` `useEffect(` occurrences, with top orchestration hotspots in `app/_layout.tsx`, `src/modules/leagues/performance/hooks/useTeamPerformance.ts`, `src/modules/player/synopsis/hooks/usePlayerSynopsis.ts`, and `src/modules/leagues/quotes/screens/QuotesScreen.tsx`
- the current green gates do not make these orchestration-heavy surfaces easier to evolve or reason about

## Goal

Decompose the densest orchestration surfaces into smaller hooks/components so routing/bootstrap logic and effect-heavy feature flows become easier to maintain without changing user-facing behavior.

## Allowed files

- `app/_layout.tsx`
- `app/components/**/*`
- `src/core/auth/**/*`
- `src/core/config/**/*`
- `src/core/theme/**/*`
- `src/modules/leagues/performance/hooks/useTeamPerformance.ts`
- `src/modules/player/synopsis/hooks/usePlayerSynopsis.ts`
- `src/modules/leagues/quotes/screens/QuotesScreen.tsx`
- adjacent extracted helpers/hooks/components directly required by those files
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- auth/product-flow redesign
- navigation tree changes unrelated to decomposition
- broad repo-wide `useEffect` rewrites outside the cited hotspots
- introducing new runtime behavior under the cover of refactoring

## Expected outcomes

1. `app/_layout.tsx` becomes materially thinner and more compositional.
2. The cited hotspot hooks/screens move repeated side-effect orchestration into focused helpers/hooks with clearer responsibilities.
3. Effect chains are reduced or made more explicit where the current flow is hard to follow.
4. Lint/typecheck/tests covering the touched surfaces remain green.

## Non-goals

- removing every `useEffect` in the repo
- redesigning auth/bootstrap UX
- changing analytics semantics except where extraction requires preserving the same events

## Validation

- run `npm run lint`
- run `npm run typecheck -- --pretty false`
- run the focused tests for the touched hotspot files where they already exist
- inspect `app/_layout.tsx` and the hotspot hooks to confirm responsibilities are split rather than merely shuffled

## Completion rule

This bundle is complete only when the cited orchestration hotspots are materially easier to read and maintain, with root layout responsibilities clearly separated and no functional regressions introduced.
