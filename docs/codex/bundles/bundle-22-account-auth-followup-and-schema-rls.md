# BUNDLE-22 Account Auth Follow-Up And Schema RLS

## Findings

- user-directed smoke follow-up after BUNDLE-21:
  - `change password` and `change email` still collapse too often to the generic `Qualcosa e andato storto. Riprova piu tardi`
  - auth email templates should include stronger branding, including the provided WinAlyze logo image
  - public schema hardening is still incomplete because several `public.*` tables remain without RLS enabled
  - birth date entry is still manual typing in auth/account flows and should move to a native-style picker interaction
- user-directed post-smoke follow-up:
  - `change password` and `change email` can still fail immediately with a false `Sessione scaduta o non valida` path on device
  - minor accounts must not be able to access age-restricted routes, starting with `league/[id]/(tabs)/quotes`

## Goal

Close the real-device account/auth follow-up gaps without broad refactors: make account security errors actionable, move birth-date entry to a picker-driven flow, finish schema-wide RLS enablement with explicit intent per table, and refresh live auth email templates with the provided WinAlyze branding.

## Allowed files

- `src/core/auth/**/*`
- `src/core/utils/**/*`
- `src/modules/auth/**/*`
- `src/modules/homepage/account/**/*`
- `app/league/[id]/(tabs)/**/*`
- `jest.setup.ts`
- `app.json`
- `package.json`
- `package-lock.json`
- `supabase/migrations/**/*`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- homepage, leagues, match, player, team, referee feature logic outside the account/auth surfaces above
- legal copy, pricing, billing, or store-metadata changes
- unrelated design-system rewrites
- fake backend behavior, fake email promises, or guessed support channels

## Workstreams

### 1. Account auth error clarity

- inspect the real `change email` and `change password` flows end-to-end
- map the common Supabase and local validation failures to explicit user-facing copy instead of the generic fallback
- keep the changes narrow to the account security surfaces and existing auth provider patterns

### 2. Birth-date picker UX

- replace manual birth-date typing with a picker-based interaction in the register flow
- keep the saved value contract unchanged (`YYYY-MM-DD` in persistence)
- align any existing account birth-date modal with the same picker behavior if that surface already exists in repo

### 3. Full schema RLS hardening

- inventory the remaining `public` tables without RLS enabled
- enable RLS on all of them
- preserve public read access only where the mobile runtime or public dataset semantics require it
- keep internal/model/support tables restricted by default instead of broadly exposed

### 4. Auth email branding follow-up

- update the live auth email HTML to include the provided WinAlyze logo asset
- keep the warmer branded structure introduced in BUNDLE-21 while improving visual identity across the main auth flows
- tune the live email-send rate limit if the current value is clearly too strict for legitimate auth flows and smoke validation
- preserve the real plaintext SMTP secret during Management API updates; do not round-trip the masked/hash-like `smtp_pass` value returned by GET config calls
- verify the live Supabase auth config after patching so unrelated auth settings do not drift

### 5. Minor-gated quotes access

- remove the false session-precheck path from sensitive account updates if it is the source of device-side failures
- block minor accounts from the `quotes` tab at registration/layout level without broadcasting the restriction before access
- keep a direct-route runtime denial in place so bookmarked/manual access cannot bypass the gate
- keep the implementation thin and reusable for future age-restricted routes

## Expected outcomes

1. `change email` and `change password` no longer hide common failures behind a single generic message.
2. Birth-date entry uses a picker-first interaction instead of raw manual typing.
3. Every `public` table has RLS enabled with explicit policy intent.
4. The live auth templates include the provided WinAlyze logo and remain flow-accurate.
5. Minor accounts cannot reach `league/[id]/(tabs)/quotes` through either the tab layout or a direct route visit.
6. `docs/codex/plan.md` and `docs/codex/status.md` reflect the active and completed follow-up work.

## Validation

- run targeted lint/tests for touched auth/account files
- verify the updated account error mapper covers the newly handled local and Supabase failure cases
- verify birth-date parsing/persistence still produces valid ISO dates
- verify the live auth template subjects/content still look correct after logo injection
- verify there are no `public` tables left with `relrowsecurity = false`
- verify the public client can still read the intended dataset tables after RLS hardening
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when the account-security follow-up is remediated repo-side, the birth-date picker flow is in place, the live auth templates are re-published with branding, and the public schema no longer contains any table with RLS disabled.
