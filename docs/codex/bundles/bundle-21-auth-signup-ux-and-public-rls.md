# BUNDLE-21 Auth Signup UX And Public RLS

## Findings

- user-directed auth follow-up after BUNDLE-20:
  - auth email templates are still too cold and too thin for release quality
  - signup failures can still collapse to the generic `Si e verificato un errore`
  - retrying signup after an error has unreliable field-focus / keyboard behavior on device
  - country selection should prioritize the device country when it can be inferred safely
  - several app-read public tables still have no RLS enabled (`bookmakers`, `markets`, and other dataset tables discovered during the follow-up review)
  - some unrestricted tables (`player_mapping_sofascore`, `prediction_ai`) are not used by the mobile runtime and should not stay broadly exposed by default

## Goal

Polish the release-facing signup experience, improve the quality of all core auth emails, prioritize country selection using the device locale when possible, and close the remaining least-privilege gaps on app-exposed public dataset tables without inventing new backend flows.

## Allowed files

- `src/core/auth/**/*`
- `src/app-lib/hooks/useForm.ts`
- `src/modules/auth/**/*`
- `supabase/migrations/**/*`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- homepage, leagues, match, player, team, referee feature logic outside the auth and migration surfaces above
- legal copy or billing flow changes
- broad query refactors unrelated to signup UX or residual RLS hardening
- fake SMTP values, fake support channels, or invented backend capabilities

## Workstreams

### 1. Signup error clarity

- map known Supabase auth failures to actionable user-facing messages instead of the generic unknown fallback
- explicitly cover signup-adjacent failures such as confirmation-email delivery issues, rate limits, and invalid profile metadata constraints
- keep messaging release-safe and non-technical while still useful

### 2. Signup retry ergonomics

- harden the register form so users can recover cleanly from a failed submit
- prefer minimal, local changes that improve retry/focus behavior rather than broad auth screen rewrites
- keep the fix consistent with existing auth form patterns

### 3. Country picker convenience

- infer a likely device country from the runtime locale when available
- surface that country at the top of the picker without silently overriding the user selection
- keep the rest of the list deterministic and searchable

### 4. Auth email quality

- improve the current auth email subjects and HTML content for the main live flows:
  - confirm sign up
  - invite user
  - magic link
  - reset password / recovery
  - email change / reauthentication
  - relevant notification emails when enabled or kept available
- keep the copy warmer, clearer, and branded without inventing support promises

### 5. Residual public RLS hardening

- inventory the currently unrestricted public tables that are actually read by the mobile app
- enable explicit read-only RLS on the dataset tables the app uses
- restrict non-runtime internal tables that do not need anon/authenticated access
- document clearly which unrestricted tables were intentionally left for a later broader database-hardening pass

## Expected outcomes

1. Signup no longer hides common operational failures behind a single generic message.
2. The register screen is safer to retry after a failed submit.
3. The country picker prioritizes the likely device country without forcing it.
4. Core auth emails are warmer, more complete, and still flow-accurate.
5. App-read public dataset tables such as `bookmakers` and `markets` have explicit read-only RLS.
6. Internal tables touched by this bundle no longer remain broadly unrestricted without reason.
7. `docs/codex/plan.md` and `docs/codex/status.md` reflect the active and completed follow-up work.

## Validation

- run targeted lint/tests for touched auth files
- verify auth error mapping covers the newly handled failure classes
- verify country sorting logic keeps the preferred device country on top without breaking search
- verify no auth screen still depends on the old generic-only failure path for known signup errors
- verify the remote auth template subjects/content are updated as intended
- verify RLS is enabled with explicit policy coverage on the tables remediated by this bundle
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when the signup UX regressions are remediated repo-side, the refreshed auth email templates are live, and the residual app-exposed public tables covered by the bundle no longer remain unrestricted.
