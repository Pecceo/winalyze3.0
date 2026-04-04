# BUNDLE-10 Leagues Error Contract

## Findings

- AUD-0033
- AUD-0034

## Goal

Eliminate fail-soft and incomplete multi-query handling in leagues `statistics` and `matchday`, so technical failures no longer appear as empty state or misleading partial success.

## Allowed files

- `src/modules/leagues/statistics/hooks/useLeagueStatistics.ts`
- `src/modules/leagues/statistics/screens/StatisticsScreen.tsx`
- `src/modules/leagues/statistics/**/*` only if directly required by the fix
- `src/modules/leagues/matchday/screens/MatchdayScreen.tsx`
- `src/modules/leagues/matchday/**/*` only if directly required by the fix
- `app/league/[id]/(tabs)/statistics.tsx` only if directly required
- `app/league/[id]/(tabs)/matchday.tsx` only if directly required
- a minimal shared leagues query-contract helper if needed under `src/modules/leagues/shared/**`
- targeted tests for affected statistics/matchday files if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- `src/modules/leagues/predictions/**`
- `src/modules/leagues/quotes/**`
- `src/modules/leagues/research/**`
- `src/modules/leagues/referee/**`
- homepage modules
- match/player/team modules
- `src/core/queryClient.ts`
- CI workflows
- broad leagues navigation redesign
- cleanup-only findings such as AUD-0035, AUD-0036, AUD-0037, AUD-0039

## Expected outcomes

1. In `statistics`, category failures are no longer presented as empty or silent partial success without explicit user-visible error semantics.
2. `StatisticsScreen` uses an explicit discriminated state such as:
   - `success`
   - `partial-error`
   - `full-error`
     or an equivalent contract with the same semantics.
3. When some categories fail, the UI surfaces that condition explicitly and allows targeted retry via `retryCategory(field)` instead of only a global refresh.
4. When all statistics categories fail, the UI renders a true error state rather than empty or misleading partial success.
5. In `matchday`, UI loading/error state is composed from `roundsQ`, `defaultRoundQ`, and `fixturesQ`, not just `fixturesQ`.
6. `MatchdayScreen` does not render empty/no-matches state until required round selection inputs are actually in success state.
7. Failures in `roundsQ` or `defaultRoundQ` produce an explicit error state with retry behavior.
8. Genuine no-data states remain supported when upstream queries truly succeed with no fixtures/statistics data.

## Non-goals

- redesigning the leagues tab system
- refactoring unrelated leagues modules
- cleaning legacy/noop tests unless strictly required by touched regressions
- changing feature flags behavior
- broad analytics redesign outside correctness of error/partial-success semantics

## Validation

- verify statistics category failures are no longer downgraded to empty/silent success
- verify `retryCategory(field)` is used for category-local retry when appropriate
- verify full-category failure produces a hard error state
- verify matchday composes loading/error across `roundsQ`, `defaultRoundQ`, and `fixturesQ`
- verify round/default-round failures no longer appear as “nessuna partita disponibile”
- verify true domain-empty states still render correctly
- run the smallest targeted lint/tests/typecheck possible on touched leagues files
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when leagues `statistics` and `matchday` explicitly distinguish technical failure from valid empty states, including partial-error handling for statistics and composite error/loading for matchday.
