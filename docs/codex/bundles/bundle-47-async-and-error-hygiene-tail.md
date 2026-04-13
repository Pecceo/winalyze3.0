# BUNDLE-47 Async And Error Hygiene Tail

## Findings

- production `app/**` and `src/**` files still contain roughly `135` silent catch / `ignore` / `no-op` patterns
- runtime code still contains `17` `.then(...)` usages across auth, homepage, match, player, and root-layout flows
- current async/error handling mixes explicit, observable failures with fail-silent persistence/helper paths, especially in `src/core/auth/storage.ts`, `src/modules/homepage/home/lib/recents.ts`, `src/modules/homepage/today/utils/persist.ts`, and `src/modules/leagues/performance/hooks/useTeamPerformance.ts`

## Goal

Normalize the remaining async/error hotspots so failures are either intentionally observable or intentionally documented as best-effort, and prefer readable `async/await` control flow where chained promises still obscure the behavior.

## Allowed files

- any `app/**/*` or `src/**/*` file that still contains the cited silent catch or `.then(...)` debt
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- swallowing new errors behind generic catch blocks
- broad feature rewrites unrelated to async/error hygiene
- changing remote service contracts unless required to expose a real local error state

## Expected outcomes

1. Touched helpers no longer fail silently without a deliberate reason.
2. Best-effort cleanup paths that remain silent are centralized and explicitly documented instead of scattered ad hoc.
3. Chained `.then(...)` hotspots in scope are converted to clearer `async/await` flows where that improves readability/error handling.
4. The touched flows preserve current user-visible behavior while making error handling easier to trace.

## Non-goals

- turning every best-effort cleanup into blocking UX
- repo-wide logging redesign
- changing analytics semantics beyond what the async cleanup requires

## Validation

- run `npm run lint`
- run `npm run typecheck -- --pretty false`
- run focused tests for the touched async/error paths where they already exist
- inspect the touched files for remaining silent catches or chained promise flow inside bundle scope

## Completion rule

This bundle is complete only when the cited async/error hotspots handle failure intentionally and the remaining promise control flow in scope is materially easier to follow.
