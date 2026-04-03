# BUNDLE-32 Referee And Match Route Polish

## Findings

- AUD-0043
- AUD-0044
- AUD-0045

## Goal

Close the remaining Phase 10 route-polish issues by removing placeholder referee detail exposure, replacing blank standalone pre-match fallbacks with explicit UX, and clearing legacy markdown route dumps from runtime paths.

## Allowed files

- `app/referee/[id]/index.tsx`
- `app/match/upcoming/[id]/analysis/index.tsx`
- `app/match/upcoming/[id]/compare/index.tsx`
- `app/match/upcoming/[id]/officials/index.tsx`
- directly related helpers/components under `src/modules/leagues/referee/**`, `src/modules/match/**`, or `src/app-lib/match/**` if directly required
- `app/match/[id].md`
- `app/player/[id].md`
- `app/team/[id].md`
- related docs under `docs/**` if directly needed for relocation
- targeted tests for the affected route wrappers if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- broad referee-detail feature buildout beyond what is needed to stop exposing a broken route
- homepage/leagues/predictions/auth/account flows
- unrelated match detail business logic
- CI workflows

## Expected outcomes

1. `/referee/[id]` is no longer exposed as a broken placeholder path in release behavior.
2. The implementation choice is explicit:
   - either a minimal functional referee detail screen exists,
   - or navigation to that route is blocked/redirected until ready.
3. Standalone pre-match routes no longer render blank containers when required params/context are missing.
4. The affected standalone routes render an explicit recovery/error/empty state that helps deep-link users recover.
5. Legacy markdown route dumps are removed from `app/**` after any useful notes are relocated into dedicated docs.

## Non-goals

- building a full referee domain from scratch
- redesigning the match navigation architecture
- broad documentation migration outside the cited files

## Validation

- verify runtime entry points no longer lead users to a broken referee placeholder page
- verify standalone pre-match routes no longer fail silently on incomplete direct access
- verify `app/**` no longer contains the cited markdown route dumps
- run the smallest focused lint/tests possible
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the remaining Phase 10 user-visible placeholder/blank route issues are gone and the route-legacy markdown files are no longer sitting in runtime namespaces.
