# BUNDLE-36 Auth Surface Contracts

## Findings

- `RegisterScreen` passes `onFocus` into `AuthTextField` even though the component props do not currently expose it
- auth component style ordering still causes hard `react-native/sort-styles` errors
- `SupabaseAuthProvider` still has a typed header-object mismatch in the current typecheck baseline
- signup regression coverage is failing in the same cluster

## Goal

Close the auth surface typing and lint drift that currently breaks the signup screen contract, while preserving the existing runtime signup flow and legal-consent behavior.

## Allowed files

- `src/modules/auth/components/**/*` only for files directly cited by the bundle findings
- `src/modules/auth/screens/RegisterScreen.tsx`
- `src/core/auth/SupabaseAuthProvider.tsx`
- targeted auth tests directly covering the touched surface
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- new legal copy authoring
- auth flow redesign beyond the current signup contract
- homepage/team/match/navigation files
- Supabase SQL or remote configuration changes

## Expected outcomes

1. `AuthTextFieldProps` explicitly exposes `onFocus?: () => void` and forwards it to the underlying input.
2. `RegisterScreen` remains aligned with the existing runtime signup flow and does not gain fallback behavior that weakens the current contract.
3. `SupabaseAuthProvider` is typed against the current header object expectations without loosening auth safety.
4. `AuthSelectField`, `AuthCard`, and `AuthPrimaryButton` are lint-clean with `react-native/sort-styles`.
5. The focused signup/auth tests pass again.

## Non-goals

- changing legal-document routing
- inventing new auth provider capabilities
- touching account preferences or billing
- broader auth test-harness work already isolated in `BUNDLE-34`

## Validation

- run focused lint on the touched auth components/screens/provider files
- run `src/modules/auth/__tests__/RegisterScreen.spec.tsx`
- run any directly affected auth-provider test coverage if the provider file changes
- run `npm run typecheck -- --pretty false` and confirm the auth cluster is cleared

## Completion rule

This bundle is complete only when the touched auth surface files are lint-clean, the signup/provider type errors are gone, and the focused auth regression suite passes without changing the runtime contract.
