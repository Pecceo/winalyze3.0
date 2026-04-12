# BUNDLE-38 Match Data Contracts And Supabase Types

## Findings

- completed/upcoming match-data tests still assume a nullable Supabase client path that no longer exists after the strict bootstrap work
- the current typecheck baseline is failing in upcoming officials around the `frequent_lineups` relation/type contract
- match completed/upcoming service tests are still drifting from the current strict client/bootstrap expectations
- Supabase generated types may be out of sync with the live schema

## Goal

Close the match-data contract drift across completed/upcoming services and, if necessary, resync generated Supabase types without weakening the strict runtime client contract introduced earlier.

## Allowed files

- `src/modules/match/completed/ball-coordinates/**/*`
- `src/modules/match/completed/formations/**/*`
- `src/modules/match/upcoming/combined-formations/**/*`
- `src/modules/match/upcoming/officials/**/*`
- `src/types/supabase.ts` only if an actual type regeneration or schema sync is required
- targeted tests directly covering the touched services
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- reintroducing nullable or fail-soft Supabase client fallbacks
- unrelated homepage/auth/team/player work
- schema casts added only to silence TypeScript
- backend/schema redesign beyond syncing the current typed surface to reality

## Expected outcomes

1. The touched match-data services and tests are aligned with the strict `getSupabaseClient()` runtime contract.
2. If `frequent_lineups` is real in the schema, `src/types/supabase.ts` is regenerated from the actual project instead of being patched with local casts.
3. If `frequent_lineups` is not real in the schema, the code is corrected to use only relations that the generated types actually expose.
4. The focused completed/upcoming suites pass again.
5. The touched cluster stops contributing to the global typecheck failure set.

## Non-goals

- new match features or UX changes
- relaxing environment/bootstrap requirements
- broad schema refactors unrelated to the failing relation contract
- zero-warning cleanup outside the touched match-data files

## Validation

- run the currently failing completed/upcoming match-data suites in this cluster
- run `npm run typecheck -- --pretty false`
- if `src/types/supabase.ts` changes, run the repo's Supabase type verification path as well
- confirm no touched file relies on nullable-client fallbacks to pass tests

## Completion rule

This bundle is complete only when the touched match-data services are type-safe against the real Supabase schema, the strict client contract remains intact, and the focused suites pass.
