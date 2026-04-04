# BUNDLE-14 Leagues Matchday Default Selection

## Findings

- user-reported leagues matchday default-round selection inconsistency

## Goal

Make the leagues `matchday` tab open the round for the current local calendar day when that day belongs to a matchday, otherwise open the next upcoming round.

## Allowed files

- `src/modules/leagues/matchday/services/queries.ts`
- `src/modules/leagues/matchday/hooks/useMatchdayMatches.ts` only if directly required by the fix
- `src/modules/leagues/matchday/screens/MatchdayScreen.tsx` only if directly required by the fix
- `src/modules/leagues/matchday/__tests__/**/*` only if directly required by the fix
- `app/league/[id]/(tabs)/matchday.tsx` only if directly required by the fix
- minimal docs updates under `docs/codex/*`

## Forbidden files

- leagues modules outside `matchday`
- homepage modules
- account/auth modules
- match/player/team/referee modules
- CI workflows
- broad date/time utility refactors outside the matchday service
- unrelated analytics or navigation redesign

## Expected outcomes

1. If the current local calendar day contains at least one fixture for the league, the default round resolves to that round.
2. If the current local calendar day contains no fixture for the league, the default round resolves to the next upcoming round after today.
3. The default selection no longer depends on the first non-final fixture status.
4. Domestic cup mode still resolves round values through `name_round` with the existing fallback behavior.
5. Missing or invalid upcoming data still returns `null` instead of inventing a round.
6. Targeted regressions cover both "today's round" and "next round" behavior.

## Non-goals

- redesigning the matchday screen UI
- changing rounds ordering or dropdown behavior
- altering the leagues error-contract work already closed in `BUNDLE-10`
- introducing app-wide timezone infrastructure changes
- refactoring unrelated leagues services

## Validation

- verify a fixture scheduled on the current local day selects that round by default
- verify no fixture on the current local day selects the next upcoming round
- verify domestic cup mode still resolves the correct round column
- verify abort and invalid-data branches still behave safely
- run the smallest targeted lint/tests possible on touched matchday files
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when matchday default selection follows the "today's round, otherwise next round" rule reliably without relying on fixture status heuristics.
