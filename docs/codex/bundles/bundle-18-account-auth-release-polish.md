# BUNDLE-18 Account Auth Release Polish

## Findings

- user-reported logout CTA overlapped by the homepage tab bar and hard to tap
- user-reported legal back buttons rendered too high and interfered with the safe area
- user-reported logout left the app on a demo-like account state instead of returning to login
- release review identified the account plan row and backup-codes placeholder as day-one scope leaks

## Goal

Polish the account and auth release surface so logout, legal navigation, and visible account options behave correctly for day-one.

## Allowed files

- `src/modules/homepage/account/**/*`
- `src/modules/auth/screens/RegisterScreen.tsx`
- `src/core/supabase/**/*`
- `app/_layout.tsx`
- `app/legal/*.tsx`
- minimal docs updates under `docs/codex/*`

## Forbidden files

- subscription checkout or pricing flows outside the account day-one hide
- auth provider rewrites outside the scoped logout/session hardening
- unrelated navigation refactors
- unrelated legal copy rewrites

## Expected outcomes

1. The account logout CTA has enough bottom spacing to remain tappable above the homepage tab bar.
2. The legal screens respect the top safe area and keep the back action tappable.
3. Logging out returns the app to `/auth/login` without leaving a demo or anonymous account surface mounted.
4. The account header no longer exposes the plan row during day-one.
5. Backup codes stay hidden unless the feature flag is explicitly enabled.
6. Targeted account and Supabase mobile tests still pass.

## Non-goals

- building the subscription plan surface for launch
- shipping backup codes
- redesigning the account information architecture

## Validation

- verify logout returns to `/auth/login`
- verify the legal back button is inside the safe area on all three legal routes
- verify the account header no longer renders the plan row or demo email fallback
- verify targeted account and Supabase tests pass
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when the account release surface no longer exposes the reported logout, legal-navigation, and day-one account-option regressions.
