# BUNDLE-03 Match Completed Error Contract

## Findings

- AUD-0042

## Goal

Eliminate fail-soft technical fallbacks in match completed tabs and introduce an explicit contract that distinguishes semantic empty states from technical errors.

## Allowed files

- `src/modules/match/completed/events/**/*`
- `src/modules/match/completed/statistics/**/*`
- `app/match/completed/**/*` only if required by the affected screens/hooks
- shared match UI/state helpers only if directly required by the bundle
- targeted tests for affected events/statistics modules if they already exist or are clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- `src/modules/homepage/**`
- `src/modules/leagues/**`
- `src/modules/player/**`
- `src/modules/team/**`
- `src/modules/referee/**`
- `src/core/queryClient.ts`
- `src/core/config/**`
- global analytics architecture except minimal event correctness directly tied to this bundle
- CI workflows
- unrelated route cleanup
- BUNDLE-04 thin-route resolver work unless strictly necessary for a local compile fix

## Expected outcomes

1. Technical errors in match-completed events/statistics services are no longer downgraded to `[]`.
2. The consumer contract clearly distinguishes:
   - `success`
   - `empty` (only when semantically valid)
   - `error`
3. Screens/hooks render explicit error UI for technical failures instead of misleading empty states.
4. Empty state remains available only for valid no-data scenarios.
5. Success/error analytics do not treat technical failures as successful empty fetches.

## Non-goals

- fixing thin-route team-id dummy issues (AUD-0041)
- redesigning the entire match domain
- changing unrelated tabs or upcoming-match flows
- broad analytics refactor outside this contract
- touching homepage/leagues error handling in this run

## Validation

- inspect all technical error branches in match completed events/statistics services
- verify no technical error path returns `[]` as a success substitute
- verify the screen state differentiates `error` from `empty`
- run the smallest targeted tests / typecheck possible for affected files
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when match completed technical failures surface as explicit error states and semantic empty remains reserved for real no-data cases.
