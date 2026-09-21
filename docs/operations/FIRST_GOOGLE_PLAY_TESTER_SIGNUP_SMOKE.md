# Google Play closed tester — registration smoke test

## Purpose

Validate the real Android closed-test build and the production Auth callback
path with at least one existing tester. This is a manual test; automated tests
and CI do not substitute for it.

## Preconditions

- The tester has installed the current WinAlyze build from the Google Play
  **closed** track, not a development client or an old internal build.
- Use a fresh, tester-controlled email inbox. Do not put credentials, reset
  links, access tokens, or screenshots containing them into the repository or
  chat.
- Perform the registration and open its email link on the **same Android
  device and app installation** that started registration.

## Steps and pass criteria

1. Open registration and complete every required field, including birth-date,
   country, and legal-consent confirmation.
2. Submit a new email/password pair and verify that the app shows the
   confirmation-email state without exposing a misleading success session.
3. Open the fresh confirmation email on that same Android device and tap its
   link once.
4. The link may first open the verified `winalyze.it` page. On that page, tap
   **Apri WinAlyze e conferma l’email** once. WinAlyze must then open, complete
   confirmation, and leave the tester signed in with the expected profile
   data.
5. Close and reopen the app. The valid session/profile must remain available.

## Record only non-sensitive evidence

Record the Play build/version code, device model and Android version, test
date/time, and pass/fail outcome. If it fails, record the visible error text
and the callback **path only**; redact the query string, codes, and tokens.

## Failure handling

Do not retry the same email link repeatedly, and do not paste the link into a
chat. Report whether the failure occurred before email delivery, on the
verified website handoff page, while opening WinAlyze, during confirmation
exchange, or after app relaunch. If more testers have already been invited,
use one of them for this gate before relying on the cohort as release evidence.
