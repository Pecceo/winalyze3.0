# BUNDLE-20 Auth Deploy Readiness

## Findings

- user-directed auth deploy hardening before release
- repo-side follow-up after BUNDLE-19:
  - tracked runtime still uses `EXPO_PUBLIC_SUPABASE_ANON_KEY` instead of the provided publishable key
  - tracked env hygiene is not release-grade
  - repo-side RLS coverage is not fully verified across the exposed public tables
  - remote Supabase Auth settings (URL config, email templates, SMTP) are still unverified in production terms
  - full auth readiness review is still missing a final remote pass

## Goal

Bring auth and its adjacent Supabase configuration to deploy-readiness by switching the mobile client to the publishable key, validating and tightening RLS, improving authentication emails, wiring production email sending through IONOS-backed SMTP, and documenting the final remaining auth risks and recommendations.

## Prerequisites

- active access to the real Supabase project dashboard or equivalent management access in the execution thread
- permission to inspect and, if approved, modify:
  - Supabase Auth URL configuration
  - Supabase Auth email templates
  - Supabase custom SMTP settings
  - database table RLS settings and policies
- the production publishable key to use:
  - `sb_publishable_ZfJJD01yFzZUf29RUPhQ5A_y7rjI5b_`
- for IONOS SMTP setup, at least one of:
  - direct IONOS account access, or
  - the SMTP values and credentials for `no-reply@winalyze.it`
- before touching SMTP, collect or verify:
  - sender mailbox: `no-reply@winalyze.it`
  - SMTP host
  - SMTP port / TLS mode
  - SMTP username
  - SMTP password
  - whether SPF, DKIM, and DMARC are already configured for `winalyze.it`

## Allowed files

- `src/core/config/env.ts`
- `src/core/config/__tests__/env.bootstrap.test.ts`
- `src/core/supabase/client.ts`
- `src/core/supabase/__tests__/client.test.ts`
- `src/core/auth/SupabaseAuthProvider.tsx`
- `src/modules/auth/**/*`
- `app/auth/**/*`
- `app/_layout.tsx`
- `app.json`
- `android/app/src/main/AndroidManifest.xml`
- `supabase/migrations/**/*`
- `supabase/functions/delete-account/index.ts`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- unrelated homepage/leagues/match/player/team/referee modules
- legal copy changes unrelated to auth email templates
- billing/subscription implementation
- fake SMTP credentials, fake secrets, or invented production values
- broad refactors outside auth, env, RLS, and Supabase configuration readiness

## Workstreams

### 1. Client key migration

- replace the runtime mobile key contract from `EXPO_PUBLIC_SUPABASE_ANON_KEY` to `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- update bootstrap validation, client initialization, and tests accordingly
- verify no client path expects or logs the old anon key env name
- do not expose or use any secret/service-role key client-side

### 2. Remote auth configuration review

- verify Supabase Auth URL configuration matches the actual app deep links used by:
  - signup confirmation
  - reset password
  - any other enabled auth email flow
- verify the allowed redirect URL list contains the real native-app redirect targets used in release builds
- document exactly which remote settings were changed and which remained already-correct

### 3. Authentication email quality

- review and improve the current email templates for at least:
  - confirm sign up
  - invite user
  - reset password
  - change email / email reauthentication flows if enabled
- keep copy clear, branded, and release-safe without inventing legal promises or support paths not actually available
- ensure links and CTA wording match the real in-app flow names

### 4. Production email sending via IONOS

- define the exact SMTP setup path for Supabase custom SMTP using the `no-reply@winalyze.it` mailbox
- verify the sender domain is permitted by IONOS for outbound sending
- if access is available, configure the real SMTP settings in Supabase Auth
- if access is not available, produce an exact fill-in checklist for the owner to execute
- explicitly verify deliverability prerequisites such as SPF/DKIM/DMARC status if they are under your control

### 5. RLS audit and remediation

- inventory the tables touched by the mobile app and classify them as:
  - public read-only dataset
  - authenticated user-owned data
  - privileged / admin-only data
- verify RLS is actually enabled on every exposed table, not only that policies exist
- for public dataset tables, keep access deliberately read-only and explicit
- for user-owned tables such as `public.profiles`, verify owner-scoped `select/insert/update` behavior and no broader access than intended
- add or correct migrations for any missing `enable row level security` or incorrect policy coverage
- document any remote drift discovered between tracked migrations and the live database

### 6. Final auth readiness review

- analyze the sign-in, sign-up, confirm-email, reset-password, change-email, change-password, delete-account, biometric lock, and logout flows end to end
- verify the publishable-key migration does not regress these flows
- review the remaining auth-adjacent risks, recommendations, and nice-to-have improvements
- explicitly call out anything that is still not deploy-perfect after the bundle

## Expected outcomes

1. The client uses the provided publishable key contract instead of the old anon-key env name.
2. Remote Supabase Auth redirect settings are verified against the real app deep links.
3. Authentication email templates are improved and aligned with the app’s real flows.
4. Supabase custom SMTP is either configured with IONOS or reduced to a precise owner checklist with no ambiguity.
5. RLS is verified and corrected across the actual app-exposed tables.
6. Any tracked env/key issues that are not acceptable for release are documented with a concrete remediation path.
7. The bundle ends with a clear go/no-go auth readiness summary.

## Validation

- run targeted lint/tests for touched auth/env/client files
- verify the client initializes with `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- verify no runtime code path still depends on `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- verify the remote Auth redirect URLs match the app routes actually used for confirm/reset flows
- verify the improved auth email templates render correctly
- if SMTP is configured, send controlled test emails for signup confirmation and password reset
- verify publishable key is the only public runtime key used by the app client
- verify no service-role key is exposed client-side
- verify RLS is enabled and policy coverage is explicit on the tables exposed by the app
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when the publishable-key migration is finished, the remote Supabase Auth configuration is verified, SMTP/email templates are handled to a production-ready standard, RLS coverage is explicitly validated, and the final auth readiness verdict is documented with no vague gaps.
