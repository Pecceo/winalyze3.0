# BUNDLE-27 Auth Consent And Test Gate

## Findings

- AUD-0021
- AUD-0023

## Goal

Add explicit signup consent to legal documents and introduce a minimum automated auth regression gate for the critical login/register/reset/confirm lifecycle, without inventing legal copy or unsupported backend capabilities.

## Allowed files

- `app/auth/**/*`
- `src/modules/auth/**/*`
- `src/core/auth/**/*` only if directly required by the signup payload or routing guard tests
- `src/modules/auth/__tests__/**/*`
- `src/core/auth/__tests__/**/*` only if directly required
- `src/modules/auth/constants/copy.ts`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- legal-page content authoring from scratch
- homepage/leagues/match/player/team/referee modules
- unrelated account preferences or billing flows
- Supabase SQL migrations unless an already-supported consent field/path explicitly requires one and the scope is consciously expanded later
- fake consent persistence claims

## Expected outcomes

1. Register/signup requires explicit user consent to terms/privacy before submission.
2. The consent UI links clearly to the existing legal routes.
3. If the current signup path has a safe supported metadata channel, consent version/timestamp is recorded there.
4. If traceable consent persistence is not supportable repo-side without new backend scope, the run must document that blocker explicitly instead of faking storage.
5. Auth flows gain focused automated coverage for the highest-risk paths such as form validation, consent gating, error mapping, and deep-link/guard behavior.

## Non-goals

- writing or changing legal copy
- inventing compliance claims beyond the actual flow
- redesigning the whole auth provider architecture
- adding broad end-to-end mobile auth tests

## Validation

- verify signup submission is blocked until consent is explicitly given
- verify the consent text links to the legal routes
- verify any consent persistence path is real and observable if implemented
- run the smallest focused auth lint/tests possible
- update `docs/codex/status.md`

## Completion rule

- AUD-0021 is closed only when signup enforces explicit consent and any claimed persistence path is real.
- AUD-0023 is closed only when critical auth flows have a focused automated regression gate recorded in the repo.
