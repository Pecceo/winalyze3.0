# BUNDLE-17 Leagues Statistics Timeout Hardening

## Findings

- user-reported `57014` Supabase statement timeouts on the first statistics load
- user-reported first-load failures on `Gol` and `Assist` that disappeared after a manual retry

## Goal

Stabilize the initial `leagues-statistics` load after the restored filtering logic by reducing query pressure without removing the bundle fixes already in place.

## Allowed files

- `src/modules/leagues/statistics/**/*`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- query orchestration outside `src/modules/leagues/statistics`
- Supabase schema/index changes
- unrelated performance refactors in other modules
- app-wide caching policy changes

## Expected outcomes

1. The statistics cold load no longer issues the heavier `limit 100` candidate window used by the old transferred-player filter.
2. `useLeagueStatistics` no longer duplicates the first-load pressure with redundant top-category prefetches.
3. `Gol` and `Assist` do not fail on the first load because of the prior timeout pattern.
4. Existing category/modal behavior remains unchanged aside from load stability.
5. Targeted regressions still pass for the restored statistics scope.

## Non-goals

- changing the statistics modal behavior
- rewriting the batching strategy outside the current scoped hardening
- introducing backend indexes or SQL view changes

## Validation

- verify the candidate window is capped for the transferred-player filter path
- verify the initial prefetch duplication is removed from the main statistics hook
- verify targeted lint/tests still pass for the full `leagues-statistics` scope
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when the restored `leagues-statistics` cold load remains within the scoped client-side hardening budget and the transferred-player filter still works.
