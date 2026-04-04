# Codex Plan

## 2026-04-04 - BUNDLE-27 Post-Completion Plan

- Bundle: `BUNDLE-27 Auth Consent And Test Gate`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-28 Core Observability And App Lib Hygiene`
- Scope notes: Auth-scoped legal screens now mirror the published website content; root-level public legal route parity remained outside this bundle scope.

## 2026-04-04 - BUNDLE-04 Post-Completion Plan

- Bundle: `BUNDLE-04 Match Thin Route Resolver`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-28 Core Observability And App Lib Hygiene`
- Scope notes: Recovery-only rerun after accidental local loss of the `BUNDLE-04` route-resolver changes; restored only the bundle wrappers, shared resolver, scoped test, and bundle journal entries.

## 2026-04-04 - BUNDLE-05 Post-Completion Plan

- Bundle: `BUNDLE-05 Leagues Routing Flags`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-28 Core Observability And App Lib Hygiene`
- Scope notes: Recovery-only rerun after accidental local loss of the `BUNDLE-05` leagues routing-flag enforcement; restored only the leagues tab/layout gating, direct-route fallbacks, scoped route test, and bundle journal entries.

## 2026-04-04 - BUNDLE-07 Post-Completion Plan

- Bundle: `BUNDLE-07 Env Bootstrap Enforcement`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-28 Core Observability And App Lib Hygiene`
- Scope notes: Recovery-only rerun after accidental local loss of the `BUNDLE-07` bootstrap enforcement; restored only the root bootstrap/config/auth-provider ordering, scoped tests, and bundle journal entries.

## 2026-04-04 - BUNDLE-08 Post-Completion Plan

- Bundle: `BUNDLE-08 Homepage Error Contract`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-28 Core Observability And App Lib Hygiene`
- Scope notes: Recovery-only rerun after accidental local loss of the `BUNDLE-08` homepage error-contract changes; restored only the localized homepage helper, scoped service changes, scoped tests, and bundle journal entries.

## 2026-04-04 - BUNDLE-12 Post-Completion Plan

- Bundle: `BUNDLE-12 Permanent Account Deletion`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: deploy `supabase/functions/delete-account`; wire transactional mail only if the final confirmation email must ship
- Next recommended step: waiting on Edge Function deployment and mail-provider decision; no broader repo changes needed inside this recovery thread
- Scope notes: Recovery-only rerun after accidental local loss of the `BUNDLE-12` account-deletion work; restored only the account deletion flow, scoped account tests, the secure Edge Function, and bundle journal entries.

## 2026-04-04 - BUNDLE-13 Post-Completion Plan

- Bundle: `BUNDLE-13 Account Preferences Stability`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: physical-device QA for locale save/revisit persistence and per-user biometric enable-disable with a saved session
- Next recommended step: `BUNDLE-14 Leagues Matchday Default Selection`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the locale/biometric account-preferences files, scoped tests, and bundle journal entry.

## 2026-04-04 - BUNDLE-14 Post-Completion Plan

- Bundle: `BUNDLE-14 Leagues Matchday Default Selection`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: physical-device QA against real schedules and device timezone changes
- Next recommended step: review the restored thread scope and stop; no further write bundle is required inside this thread
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the matchday default-round resolver, scoped tests, and bundle journal entry.
