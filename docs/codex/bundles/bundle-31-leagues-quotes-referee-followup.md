# BUNDLE-31 Leagues Quotes / Referee Follow-up

## Findings

- AUD-0039
- AUD-0040

## Goal

Reduce Phase 9 maintenance and runtime overhead by removing the legacy Quotes 7-step stack from the release path and by lazy-loading referee results only when the user actually enters results mode.

## Allowed files

- `app/league/[id]/(tabs)/quotes.tsx`
- `app/league/[id]/(tabs)/referee.tsx`
- `src/modules/leagues/quotes/**/*`
- `src/modules/leagues/referee/**/*`
- targeted tests for affected quotes/referee behavior
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- predictions/research business logic
- feature-flag plumbing already closed in the earlier routing-flags work unless strictly needed to preserve behavior
- homepage/auth/match/player/team modules
- Supabase schema redesign unrelated to the lazy-query toggle

## Expected outcomes

1. The release path for Quotes is centered on the active runtime flow, not the dormant 7-step wizard stack.
2. Legacy Quotes components/tests/docs that are not part of the runtime flow are removed or explicitly segregated from release-gating coverage.
3. `leagues/referee` no longer executes the heavy results query on first mount when the default mode is still `discipline`.
4. Results data still becomes available on the first explicit switch into `results`, with cache reuse preserved for later toggles.

## Non-goals

- redesigning the live Quotes UX
- changing referee data contracts beyond lazy query orchestration
- touching unrelated leagues tabs

## Validation

- verify the Quotes runtime path no longer depends on the legacy 7-step stack
- verify legacy Quotes tests no longer give false confidence for non-runtime code
- verify referee results query is gated by `viewMode === 'results'`
- run the smallest focused lint/tests possible
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the runtime Quotes path is the only release-relevant path left and referee results are no longer fetched eagerly on tab mount.
