# BUNDLE-30 Leagues Hygiene Part 1

## Findings

- AUD-0035
- AUD-0036
- AUD-0037

## Goal

Close the low-risk Phase 8 leagues hygiene debt by removing unused layout shells, deleting noop duplicate tests, and relocating blueprint markdown out of runtime namespaces.

## Allowed files

- `src/modules/leagues/detail/LeagueLayout.tsx`
- `src/modules/leagues/matchday/__tests__/useMatchdayMatches.options.test.ts`
- `src/modules/leagues/matchday/__tests__/useMatchdayMatches.options.test.tsx`
- `src/modules/leagues/newmodule.md`
- `app/league/[id].md`
- related docs under `docs/**` if directly needed for relocation
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- leagues runtime business logic in `statistics`, `matchday`, `teams`, `predictions`, `quotes`, `research`, or `referee`
- navigation changes
- homepage/auth/match/player/team modules
- broad docs reorganization outside the cited files

## Expected outcomes

1. There is only one real source of truth for the leagues layout path; the unused shell is removed or truly wired with accurate ownership.
2. The placeholder/noop duplicate matchday test file is gone, while the real behavioral suite remains.
3. Large blueprint markdown files no longer live inside runtime route/module namespaces.
4. Any useful design notes extracted from those markdown files are preserved under a dedicated docs location instead of being lost silently.

## Non-goals

- new leagues feature work
- changing healthy matchday/statistics runtime behavior
- refactoring unrelated tests

## Validation

- verify the cited leagues layout shell is no longer misleading dead code
- verify only the real matchday options test remains
- verify runtime namespaces no longer contain the cited blueprint markdown files
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the Phase 8 leagues hygiene findings are actually removed or relocated, not merely documented as future cleanup.
