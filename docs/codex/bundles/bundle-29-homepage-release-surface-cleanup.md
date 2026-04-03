# BUNDLE-29 Homepage Release Surface Cleanup

## Findings

- AUD-0030
- AUD-0031

## Goal

Remove unfinished and legacy homepage release surface from the active route namespace so the primary homepage navigation exposes only supported runtime paths.

## Allowed files

- `app/homepage/**/*`
- `src/modules/homepage/winai/**/*`
- `src/modules/homepage/shared/**/*` only if directly required by route cleanup
- `app/components/Header.tsx` only if directly required by the legacy-homepage cleanup
- `src/core/flags/index.ts` only if directly required for a real gate
- targeted tests for affected homepage routing/tab behavior if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- homepage `home`, `today`, `duels`, or `price` business logic unrelated to the cited findings
- auth/account/legal flows
- leagues/match/player/team/referee modules
- broad navigation redesign outside homepage route hygiene
- fake WinAI implementation

## Expected outcomes

1. The WinAI tab is no longer exposed in the release navigation while the screen is still placeholder-only.
2. The route namespace under `app/homepage/**` contains only files that are truly part of routing or required layouts.
3. Dummy compatibility exports and unused legacy route-adjacent components are removed, relocated, or clearly consolidated into the real module layer.
4. Direct route behavior remains intentional and does not expose accidental legacy surfaces.

## Non-goals

- building the WinAI feature
- redesigning the homepage tab system
- refactoring healthy homepage module internals

## Validation

- verify the WinAI tab is hidden/disabled in the intended release path
- verify `app/homepage/**` no longer carries dummy non-route compatibility files
- run the smallest focused lint/tests or routing smoke possible
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the homepage release surface no longer exposes placeholder WinAI or legacy route-tree noise inside `app/homepage/**`.
