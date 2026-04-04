# BUNDLE-05 Leagues Routing Flags

## Findings

- AUD-0038

## Goal

Apply the existing `leagues_quotes` and `leagues_search` kill-switches at actual leagues runtime routing/tab level so `quotes` and `research` can be disabled safely without hotfixes.

## Allowed files

- `app/league/[id]/(tabs)/_layout.tsx`
- `app/league/[id]/(tabs)/quotes.tsx`
- `app/league/[id]/(tabs)/research.tsx`
- directly related flag-aware route helpers under `src/modules/leagues/**` if required
- `src/core/flags/index.ts` only if needed to consume already-defined helpers correctly
- targeted tests for affected leagues tab/routing behavior if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- `src/modules/leagues/predictions/**`
- `src/modules/leagues/referee/**`
- homepage modules
- match/player/team modules
- auth/legal/compliance modules
- CI workflows
- large navigation refactors outside the affected leagues tabs
- feature implementation changes inside quotes/research business logic unrelated to flag enforcement

## Expected outcomes

1. `quotes` tab is not mounted when the corresponding flag is OFF.
2. `research` tab is not mounted when the corresponding flag is OFF.
3. Direct route access to disabled `quotes` or `research` paths no longer mounts the live screen silently.
4. Disabled routes render an explicit feature-disabled fallback or redirect to an allowed safe destination.
5. When flags are ON, runtime behavior remains available as intended.

## Non-goals

- redesigning leagues navigation
- changing quotes/research feature internals
- cleaning quotes legacy 7-step stack (AUD-0039)
- optimizing referee eager queries (AUD-0040)
- refactoring unrelated tab visibility rules

## Validation

- verify the tab layout conditionally mounts `quotes` and `research` based on the existing flags
- verify direct route access is blocked or redirected when the flag is OFF
- verify the enabled path still works when the flag is ON
- run the smallest targeted lint/tests possible
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the existing `quotes` and `research` flags are truly enforced at runtime tab/route level, not just defined in the core flags layer.
