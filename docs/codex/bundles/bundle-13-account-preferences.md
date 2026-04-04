# BUNDLE-13 Account Preferences Stability

## Findings

- user-reported account locale persistence inconsistency
- user-reported biometric preference reliability gap

## Goal

Make the account preferences flow reliable for language and biometric access, so the selected locale is reflected consistently and biometric login becomes a real saved per-user preference.

## Allowed files

- `src/modules/homepage/account/screens/AccountScreen.tsx`
- `src/modules/homepage/account/components/**/*` only if directly required by the fix
- `src/modules/homepage/account/constants/index.ts`
- `src/modules/homepage/account/i18n/*` only if directly required by the fix
- `src/modules/homepage/account/__tests__/**/*` only if directly required by the fix
- `src/modules/auth/constants/copy.ts`
- `src/modules/auth/screens/LoginScreen.tsx` only if directly required
- `src/core/auth/**/*` only if directly required by the fix
- `src/core/i18n/index.ts`
- `app/_layout.tsx` only if directly required by the fix
- minimal docs updates under `docs/codex/*`

## Forbidden files

- leagues modules
- homepage modules outside `account`
- match/player/team/referee modules
- CI workflows
- legal copy or compliance copy changes
- broad auth/navigation redesign outside account preferences
- unrelated refactors in shared theme/query infrastructure

## Expected outcomes

1. Changing language from the account screen updates the active locale immediately and does not fall back to a stale previously saved locale when the user reopens the screen.
2. The account screen reads locale state reactively instead of relying on a stale snapshot.
3. Touched account/auth copy used in the locale and biometric flow is no longer frozen at module import time.
4. The account module exposes an explicit biometric preference control.
5. Enabling biometrics requires a real biometric authentication success before the preference is saved.
6. Biometric preferences are persisted per user and survive app relaunch with the same saved session.
7. Login continues to offer biometric unlock only when a saved session and an enabled biometric preference both exist.

## Non-goals

- redesigning the full account information architecture
- changing signup/profile requirements unrelated to locale or biometrics
- altering account deletion flow semantics
- changing legal/support routing
- touching leagues/matchday logic in this bundle

## Validation

- verify the account locale selector reflects the active locale after save and on screen revisit
- verify locale persistence no longer prefers stale profile data over the active locale
- verify biometric enable requires successful local authentication
- verify biometric enable/disable persists per user
- verify biometric login gating still depends on saved session plus saved preference
- run the smallest targeted tests/lint possible on touched account/auth/core files
- update `docs/codex/status.md`
- update `docs/codex/plan.md`

## Completion rule

This bundle is complete only when account language and biometric preferences behave as real persisted user settings rather than stale UI snapshots or one-shot prompts.
