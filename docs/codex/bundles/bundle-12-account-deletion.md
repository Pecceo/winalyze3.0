# BUNDLE-12 Permanent Account Deletion

## Findings

- AUD-0022

## Goal

Implement a real permanent account deletion flow that users can initiate in-app, backed by a secure server-side deletion path.

## Allowed files

- `src/modules/homepage/account/components/AccountMenu.tsx`
- account deletion UI/screens directly related to the current flow
- `src/core/auth/**/*` only if needed
- Supabase Edge Function or server-side deletion endpoint
- related typed client helpers
- delete-account public page content if stored in repo
- `docs/codex/status.md`

## Forbidden files

- unrelated feature modules
- pricing/leagues/match/homepage non-account code
- CI workflows
- fake client-side admin deletion
- exposing service_role to client code

## Expected outcomes

1. User can initiate deletion inside the app.
2. Confirmation requires an explicit destructive confirmation step (`ELIMINA`).
3. Client calls a secure server-side deletion path.
4. Server deletes user-linked app data, then deletes Supabase auth user permanently.
5. User is signed out and receives a confirmation email.
6. Public deletion page/link exists for store compliance.

## Validation

- verify no client code exposes service_role or performs admin delete directly
- verify deletion path is server-side only
- verify destructive confirmation is enforced
- verify sign-out / post-delete behavior
- verify public deletion page/link exists
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when AUD-0022 is implemented repo-side with a real server-side deletion flow.
