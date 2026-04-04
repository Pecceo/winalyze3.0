# BUNDLE-04 Match Thin Route Resolver

## Findings

- AUD-0041

## Goal

Remove dummy team identifiers from thin match routes and introduce a minimal shared resolver that derives real team identity from `fixtureId` before rendering screens that require true home/away semantics.

## Allowed files

- `app/match/completed/[id]/events/index.tsx`
- `app/match/completed/[id]/formations/index.tsx`
- `app/match/upcoming/[id]/ball-coordinates/index.tsx`
- any directly related thin wrappers under `app/match/**` that are part of the same finding
- minimal shared resolver/helper under `src/modules/match/**` or `src/app-lib/match/**` if needed
- directly affected hooks/utils that currently depend on fake team ids
- targeted tests for the affected wrappers/resolver if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- homepage modules
- leagues modules
- pricing/auth/compliance modules
- referee placeholder route work (AUD-0043)
- broader pre-match fallback cleanup (AUD-0044)
- global routing redesign
- CI workflows
- unrelated match screens that do not participate in the dummy team-id issue

## Expected outcomes

1. No thin route uses `fixtureId` as a fake `homeTeamId` / `awayTeamId`.
2. A shared resolver derives real home/away team ids and minimal identity data from `fixtureId`.
3. Thin wrappers wait for resolver success before mounting screens that require real team ids.
4. If the resolver cannot derive teams, wrappers render an explicit failure state instead of passing dummy values or showing misleading blank UI.
5. Home/away-dependent logic in the affected screens/hooks no longer relies on fabricated ids.

## Non-goals

- rewriting all match routes
- fixing generic empty/error contract issues outside the thin-route resolver scope
- addressing unrelated pre-match standalone route fallbacks
- redesigning screen contracts across the whole match domain

## Validation

- verify no remaining dummy assignment pattern uses `fixtureId` as `home/away` team id in the affected wrappers
- verify the resolver returns real team identity for the targeted route set
- verify wrappers handle unresolved fixtures explicitly
- run the smallest targeted tests / typecheck possible for affected files
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the affected thin routes no longer pass fake team ids and instead resolve or explicitly fail with correct UX.
