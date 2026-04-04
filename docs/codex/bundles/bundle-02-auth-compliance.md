# BUNDLE-02 Auth / Legal / Compliance

## Findings

- AUD-0019
- AUD-0020
- AUD-0022

## Goal

Close the highest-priority repo-side auth/legal/compliance gaps without inventing legal copy or backend capabilities that do not exist.

## Allowed files

- `app/_layout.tsx`
- `app/auth/_layout.tsx`
- `app/auth/login.tsx`
- `app/auth/register.tsx`
- `app/auth/forgot-password.tsx`
- `app/auth/check-email.tsx`
- `app/auth/confirm.tsx`
- `app/auth/reset-password.tsx`
- `app/legal/privacy.tsx`
- `app/legal/terms.tsx`
- `app/legal/responsible.tsx`
- `src/modules/auth/screens/**/*`
- `src/modules/auth/constants/copy.ts`
- `src/modules/homepage/account/components/LegalLinksCard.tsx`
- `src/modules/homepage/account/components/AccountMenu.tsx`
- `src/modules/homepage/account/types/index.ts`
- `src/core/auth/SupabaseAuthProvider.tsx`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- `src/modules/homepage/price/**`
- `src/modules/homepage/home/**`
- `src/modules/homepage/today/**`
- `src/modules/homepage/duels/**`
- `src/modules/leagues/**`
- `src/modules/match/**`
- `src/core/config/**`
- `src/core/queryClient.ts`
- backend migrations / Supabase SQL
- CI workflows
- any billing / checkout code
- any large architectural refactor outside auth/legal routing and account lifecycle

## Expected outcomes

1. `/legal/*` routes are reachable for anonymous users without forced redirect to login.
2. Auth-entry screens expose visible links to legal routes before login.
3. Account area exposes a clear `Delete account` path in-app.
4. The delete-account flow uses existing auth/provider capabilities only, with explicit confirmation and safe sign-out behavior.
5. Legal screens no longer rely on the generic placeholder-only state **if owner-approved legal copy already exists in the repository**.
6. If owner-approved legal copy does **not** exist in the repository, the bundle must not invent it; instead it must:
   - keep the screens structurally ready,
   - surface version / owner / last-updated placeholders clearly,
   - document the remaining owner-side blocker in `docs/codex/status.md`.

## Non-goals

- writing final legal copy from scratch
- inventing compliance claims
- implementing backend data-purge infrastructure that does not exist
- removing all Clerk remnants
- implementing signup consent capture (AUD-0021 is separate unless explicitly added later)
- introducing unrelated auth refactors

## Validation

- verify anonymous navigation can reach `/legal/privacy`, `/legal/terms`, and `/legal/responsible`
- verify auth screens expose legal links pre-login
- verify authenticated users can reach a visible `Delete account` path from account UI
- verify the delete-account flow requires explicit user confirmation
- verify no generic `Contenuto in aggiornamento...` placeholder remains **unless** the run documents a hard blocker due to missing owner-provided copy
- update `docs/codex/status.md`

## Completion rule

- AUD-0020 must be closed repo-side.
- AUD-0022 must be closed repo-side.
- AUD-0019 is considered closed only if final legal content already exists in repo and is correctly wired.
- If final legal content is absent from the repo, AUD-0019 must be marked `partial` with an explicit owner/content blocker.
