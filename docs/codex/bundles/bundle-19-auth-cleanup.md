# BUNDLE-19 Auth Cleanup

## Findings

- thread-scoped Clerk remnants remained in runtime hooks, env bootstrap, dependencies, and Supabase edge function folders after the auth migration
- signup still persisted `plan_id: 'bronze'` even though subscriptions are not part of day-one
- release-readiness review required the repo auth surface to keep only the active Supabase path

## Goal

Remove the remaining Clerk-era repository surface from the active runtime and stop persisting the launch-day placeholder plan id during signup.

## Allowed files

- `src/app-lib/hooks/**/*`
- `src/core/config/**/*`
- `src/modules/auth/screens/RegisterScreen.tsx`
- `supabase/functions/clerk-*`
- `package.json`
- `package-lock.json`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- the active Supabase auth provider flow
- remote Supabase dashboard configuration
- unrelated package upgrades
- bundle scopes outside the Clerk cleanup and signup placeholder removal

## Expected outcomes

1. No active runtime hook export depends on Clerk.
2. The runtime env bootstrap no longer carries Clerk-only keys.
3. The Clerk edge-function remnants are removed from `supabase/functions`.
4. `RegisterScreen` no longer writes `plan_id: 'bronze'`.
5. The lockfile reflects the dependency cleanup.
6. Targeted env and auth tests still pass.

## Non-goals

- changing live Supabase dashboard settings
- restructuring the current Supabase auth provider
- implementing any new account capability

## Validation

- verify no active runtime reference to `useClerkAuth`, `EXPO_USE_CLERK`, or `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` remains
- verify `RegisterScreen` signup metadata no longer writes `plan_id`
- verify targeted env/auth lint and tests pass
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when the repo runtime and dependency surface are cleanly Supabase-only for the restored auth scope.
