# BUNDLE-08 Homepage Error Contract

## Findings

- AUD-0029

## Goal

Eliminate fail-soft homepage service behavior that masks technical faults as valid empty data in `home`, `today`, and `duels`, and restore correct UI/error tracking semantics.

## Allowed files

- `src/modules/homepage/home/services/getLeagues.ts`
- `src/modules/homepage/home/hooks/useLeagues.ts`
- `src/modules/homepage/home/screens/HomeScreen.tsx`
- `src/modules/homepage/today/services/queries.ts`
- `src/modules/homepage/today/hooks/useTodayMatches.ts`
- `src/modules/homepage/today/screens/TodayScreen.tsx`
- `src/modules/homepage/duels/services/queries.ts`
- `src/modules/homepage/duels/hooks/useLeaguesList.ts`
- `src/modules/homepage/duels/screens/DuelsTeamsScreen.tsx`
- `src/modules/homepage/duels/screens/DuelsAdhocScreen.tsx` only if directly required
- a minimal shared homepage query-contract helper if needed under `src/modules/homepage/shared/**`
- targeted tests for affected homepage services/hooks/screens if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- `src/modules/homepage/price/**`
- `src/modules/homepage/winai/**`
- `app/league/**`
- `app/match/**`
- `src/modules/leagues/**`
- `src/modules/match/**`
- `src/core/queryClient.ts`
- `src/core/config/**`
- CI workflows
- legal/auth/account deletion flows
- broad analytics redesign outside the success/error correction required by this finding

## Expected outcomes

1. Technical client/query/validation/exception failures in homepage `home/today/duels` services are no longer downgraded to `[]`.
2. Consumers distinguish between:
   - `success`
   - `empty` for real no-data states
   - `error` for technical failures
3. `HomeScreen`, `TodayScreen`, and `DuelsTeamsScreen` no longer show misleading empty UI for technical faults.
4. `useTodayMatches` and any directly related homepage tracking no longer emit success events for upstream technical failures.
5. The fix remains localized to homepage modules and uses a consistent contract.

## Non-goals

- fixing pricing checkout readiness (AUD-0032)
- cleaning WinAI placeholder or homepage dead-code routes
- redesigning homepage navigation
- changing unrelated feature logic
- cross-app global error-contract refactors outside homepage
- solving repo-wide typecheck failures outside the touched homepage surface

## Validation

- verify homepage technical failure paths no longer return `[]` as success-like data
- verify true domain-empty states still render correctly
- verify `HomeScreen`, `TodayScreen`, and `DuelsTeamsScreen` distinguish `error` from `empty`
- verify homepage tracking no longer emits success on technical failure paths
- run the smallest targeted lint/tests/typecheck possible on touched homepage files
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when homepage `home/today/duels` has an explicit error-vs-empty contract and technical failures no longer degrade to misleading empty state or false success telemetry.
