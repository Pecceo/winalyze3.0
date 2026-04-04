# BUNDLE-20 Auth Remote Checklist

## Repo-side changes completed

- Runtime mobile auth now expects `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- The app client now uses the publishable key for Supabase initialization and for the delete-account Edge Function `apikey` header.
- Change-email now passes an explicit mobile redirect via `emailRedirectTo`, so the confirmation flow no longer depends on the dashboard `Site URL` to land back in-app.
- Tracked SQL now includes `supabase/migrations/20260331_0001_auth_deploy_readiness_rls.sql` to enforce explicit RLS coverage for app-exposed tables and shared prediction persistence tables.

## App deep links derived from the repo

- signup confirmation: `winalyze://auth/confirm`
- reset password: `winalyze://auth/reset-password`
- change email confirmation: `winalyze://auth/confirm`

Supabase native deep-linking guidance requires the app scheme to be registered in the client and the corresponding redirect URL to be present in the Auth redirect allow-list. Source: [Native Mobile Deep Linking](https://supabase.com/docs/guides/auth/native-mobile-deep-linking).

## Publicly observable Supabase Auth state (verified 2026-03-31)

Observed via `GET https://qxzlnjjzvljtdyewyjhb.supabase.co/auth/v1/settings` with the live publishable key:

- `external.email = true`
- `external.anonymous_users = false`
- `disable_signup = false`
- `mailer_autoconfirm = false`
- `phone_autoconfirm = false`
- social providers all reported disabled

This endpoint does not expose the Auth redirect allow-list, `Site URL`, email template content, or custom SMTP credentials/settings.

## Domain and SMTP evidence (verified 2026-03-31)

- MX for `winalyze.it`:
  - `mx00.ionos.it`
  - `mx01.ionos.it`
- SPF for `winalyze.it`:
  - `v=spf1 include:_spf-eu.ionos.com ~all`
- DMARC for `_dmarc.winalyze.it`:
  - `v=DMARC1; p=none;`
- DKIM:
  - not verified from the repo/local shell because the active selector is not discoverable without DNS panel access or a real delivered message header

SMTP reachability and credential evidence:

- `smtp.ionos.it:465` is reachable at TCP level, but a direct SMTPS send attempt from the shell closed during transport negotiation
- `smtp.ionos.it:587` accepted a real STARTTLS-authenticated send attempt with the supplied `no-reply@winalyze.it` credentials

Recommended Supabase custom SMTP values:

- host: `smtp.ionos.it`
- port: `587`
- security: `STARTTLS`
- username: `no-reply@winalyze.it`
- sender email: `no-reply@winalyze.it`
- sender name: `WinAlyze`

Do not store the SMTP password in the repo. Keep it only in Supabase dashboard secrets/custom SMTP settings.

## Email template guidance to apply in Supabase Auth

Keep CTA links on Supabase-managed auth templates pointed at `{{ .ConfirmationURL }}`. The current app confirm/reset/change-email flows expect Supabase to complete its server-side verification step and then redirect into the mobile deep link carrying auth session tokens.

Suggested subject/CTA copy:

- Confirm signup:
  - subject: `Conferma il tuo account WinAlyze`
  - CTA label: `Conferma email`
  - body guidance: confirm the account creation, tell the user to tap the button to finish setup in the app, and say they can ignore the email if they did not request it
- Reset password:
  - subject: `Reimposta la password di WinAlyze`
  - CTA label: `Reimposta password`
  - body guidance: explain that the button opens the secure password-reset flow in the app and that the email can be ignored if unsolicited
- Invite user:
  - subject: `Sei stato invitato su WinAlyze`
  - CTA label: `Accetta invito`
  - body guidance: explain that the button opens WinAlyze to complete account activation
- Change email / reauthentication:
  - subject: `Conferma il nuovo indirizzo email`
  - CTA label: `Conferma nuova email`
  - body guidance: explain that the button confirms the requested email change in WinAlyze and can be ignored if the change was not requested

Avoid adding unsupported support promises, legal claims, or web-only fallback flows that the app does not actually provide.

## Live remote pass completed on 2026-04-03

Applied through the Supabase Management API:

- `site_url` updated to `https://winalyze.it`
- Auth redirect allow-list reduced to:
  - `winalyze://auth/confirm`
  - `winalyze://auth/reset-password`
- custom SMTP configured in Supabase Auth with:
  - host `smtp.ionos.it`
  - port `587`
  - user `no-reply@winalyze.it`
  - sender email `no-reply@winalyze.it`
  - sender name `WinAlyze`
- email subjects and templates updated for:
  - confirm signup
  - invite user
  - reset password
  - change email
  - reauthentication

Applied live SQL from `supabase/migrations/20260331_0001_auth_deploy_readiness_rls.sql`:

- app-exposed public dataset tables now have `rls_enabled = true`
- legacy `Access only for my user` policies were removed from the targeted tables
- `prediction_emissions` and `prediction_settlements` now have explicit authenticated-only `select/insert/update` policies
- `profiles` owner-scoped policies remained unchanged

Live verification after apply:

- anon REST read on `leagues` succeeds
- anon REST read on `prediction_emissions` returns no rows under RLS, as expected without an anon policy

## Remaining non-blocking follow-up

- verify DKIM in the IONOS/DNS control plane or from a delivered message header
- consider tightening DMARC from `p=none` after delivery checks
- run one real-device smoke for signup confirmation, reset password, and change email with inbox verification
