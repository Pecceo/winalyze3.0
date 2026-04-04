# BUNDLE-07 Env Bootstrap Enforcement

## Findings

- AUD-0025

## Goal

Enforce centralized runtime environment validation during app bootstrap so configuration failures surface explicitly and early, instead of degrading later through distributed `null` / fail-soft behavior.

## Allowed files

- `app/_layout.tsx`
- `src/core/config/env.ts`
- `src/core/supabase/client.ts`
- `src/core/supabase/index.ts`
- `src/core/auth/**/*` only if directly required by bootstrap ordering
- `src/core/queryClient.ts` only if directly required by bootstrap ordering
- a minimal shared bootstrap helper under `src/core/config/**` or `src/core/bootstrap/**` if needed
- a minimal bootstrap error UI component if needed
- targeted tests for affected bootstrap/env surfaces if present or clearly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- feature modules under `src/modules/**`
- `app/homepage/**`
- `app/league/**`
- `app/match/**`
- `app/player/**`
- `app/team/**`
- Android native config
- CI workflows
- legal/auth compliance content
- analytics redesign unrelated to bootstrap enforcement
- broad env policy cleanup such as de-versioning `.env.*` files (that is separate from this bundle)

## Expected outcomes

1. Runtime env validation is executed during bootstrap before dependent services rely on env values.
2. Missing/invalid required env no longer degrades silently to a `null` Supabase client.
3. Bootstrap failure is surfaced through one explicit, operable failure path instead of distributed downstream faults.
4. Startup order makes the env gate run before auth/supabase/query initialization that depends on required config.
5. Repo-side implementation remains minimal and does not spill into feature modules.

## Non-goals

- redefining the env schema itself unless strictly required for enforcement
- de-versioning `.env.*` files
- redesigning analytics/query persistence
- removing all legacy Clerk traces
- adding a full release CI env policy
- fixing unrelated downstream module typecheck/test failures

## Validation

- verify there is a real bootstrap callsite for env validation
- verify bootstrap env validation runs before dependent auth/supabase/query initialization
- verify invalid/missing env no longer returns or relies on a silent `null` Supabase client path
- verify bootstrap failure produces one explicit failure state/path
- run the smallest targeted lint/tests/typecheck possible on the touched bootstrap/config surface
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when env validation is truly enforced at runtime bootstrap and config failure no longer degrades silently through downstream initialization paths.
