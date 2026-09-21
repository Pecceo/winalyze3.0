# BUNDLE-60 Auth Session Resilience

## Findings

- Codex Security finding `csf_7eb6b6ce802d0fb5a14af927`: logout ignores Supabase's structured error and the SecureStore adapter suppresses deletion failures, so the UI can report success while reusable local session material remains.
- Codex Security finding `csf_bea0117b5b4fedcc7eb275c0`: malformed percent encoding reaches unguarded `decodeURIComponent` calls before either callback screen's error handler.
- The separate custom-scheme/session-binding finding is not fully solvable without a verified HTTPS callback domain plus hosted Supabase Auth redirect/template configuration; this bundle must not claim to close it.

## Goals

- Make SecureStore deletion failures observable and add a bounded exhaustive purge/verification path for all configured Supabase auth keys and chunks.
- Always attempt and verify local credential purge even when remote sign-out fails; never resolve logout successfully when remote revocation or verified local purge failed.
- Make callback parsing non-throwing and bounded for malformed/oversized input.
- Keep callback screens in a deterministic invalid-link state instead of executing synchronous parser exceptions.

## Allowed files

- `src/core/auth/storage.ts`
- `src/core/auth/SupabaseAuthProvider.tsx`
- `src/core/auth/__tests__/storage.test.ts`
- `src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx`
- `src/core/supabase/client.ts`
- `src/core/supabase/index.ts`
- `src/core/supabase/__tests__/client.test.ts`
- `src/modules/auth/utils/parseAuthTokens.ts`
- `src/modules/auth/screens/ConfirmEmailScreen.tsx`
- `src/modules/auth/screens/ResetPasswordScreen.tsx`
- `src/modules/auth/__tests__/parseAuthTokens.test.ts`
- `src/modules/auth/__tests__/authCallbackScreens.spec.tsx`
- `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`
- `docs/codex/bundles/bundle-60-auth-session-resilience.md`
- append-only entries in `docs/codex/status.md` and `docs/codex/plan.md`

## Non-goals

- Claiming that the claimable `winalyze://` scheme is equivalent to a verified App/Universal Link.
- Inventing a production web domain, Apple association file, Android asset links file, or Supabase dashboard redirect configuration.
- Changing signup, password, profile, payment, or entitlement behavior.
- Swallowing logout failures merely to preserve the prior UI flow.

## Validation

1. Add fault-injection tests for structured/throwing sign-out errors, SecureStore deletion failure, purge verification failure, and successful purge.
2. Add hostile callback tests for malformed percent encodings, oversized inputs, unexpected callback paths, and valid confirmation/recovery links.
3. Run focused auth/storage/client tests, auth module lint/typecheck, root typecheck, and relevant regression tests.
4. Run Codex Security diff review and graph update.

## Stop conditions

- Stop if a successful logout cannot prove all configured local auth keys and bounded chunk slots absent.
- Stop if the callback change rejects a current supported confirmation or recovery URL shape.
- Stop before claiming the custom-scheme finding fixed without a real verified domain and hosted configuration evidence.

## Outcome

- Status: completed locally on 2026-08-24.
- Logout now observes structured and thrown Supabase errors, attempts a bounded exhaustive local purge on every path, clears in-memory React auth state, and resolves only when remote sign-out and verified local cleanup both succeed.
- Supabase Auth now uses an explicit project-derived storage key. Cleanup covers the installed `auth-js` session, `-code-verifier`, and `-user` key family.
- Callback decoding is non-throwing and bounded; raw custom-scheme URLs are checked against the expected protocol/path when available, while router-provided parameters remain supported when no raw URL is supplied.
- Focused validation: 5 suites, 27/27 tests; changed-file ESLint passed; root `tsc --noEmit` passed; changed-file Prettier check passed after formatting.
- Full regression: 426 suites and 1865 tests passed. Two unrelated suites failed only because they reference existing migrations with obsolete timestamps; this is recorded as the next isolated test-hygiene checkpoint rather than hidden as a green run.
- Codex Security diff scan `55707cd3-330b-4ed1-90c7-a2ef6b04ca58`: complete 12/12 changed-source coverage, zero findings. TAC status was unavailable because the advisory connector was not connected.
- Findings closed: `csf_7eb6b6ce802d0fb5a14af927` and `csf_bea0117b5b4fedcc7eb275c0`.
- Residual boundary: the separate custom-scheme finding remains open until a verified HTTPS domain and hosted Supabase/device configuration can be proven.
