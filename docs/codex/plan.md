# Codex Plan

## 2026-05-10 - Release Publication Prep Follow-Up

- Bundle: ad-hoc release publication prep
- Outcome: completed locally and journaled in `status.md`
- Open follow-ups: confirm `com.winalyze.app` as the definitive iOS/Android store identifier; configure EAS environment values and `SENTRY_AUTH_TOKEN`; run a release-like build smoke with Sentry before submission
- Next recommended step: perform the EAS production/preview environment setup, then run `npx eas build --platform android --profile production` and `npx eas build --platform ios --profile production` when store metadata is ready
- Scope notes: Pricing was hidden without deleting the module, Account now occupies the former pricing tab slot, and historical refactor/agent/template artifacts were removed from the tracked repo surface.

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

## 2026-04-04 - BUNDLE-15 Post-Completion Plan

- Bundle: `BUNDLE-15 Leagues Statistics Minimum Sample`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: real-league QA for early-season minimum-sample empty states
- Next recommended step: `BUNDLE-16 Leagues Statistics Current Team Filter`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the `src/modules/leagues/statistics` minimum-sample scope, scoped tests, bundle docs, and journal entries.

## 2026-04-04 - BUNDLE-16 Post-Completion Plan

- Bundle: `BUNDLE-16 Leagues Statistics Current Team Filter`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: real-data QA for provider lag on `players.team_id`
- Next recommended step: `BUNDLE-17 Leagues Statistics Timeout Hardening`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the `src/modules/leagues/statistics` current-team filter, player-row logo update, scoped tests, bundle docs, and journal entries.

## 2026-04-04 - BUNDLE-17 Post-Completion Plan

- Bundle: `BUNDLE-17 Leagues Statistics Timeout Hardening`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: real-league cold-load QA on heavy competitions
- Next recommended step: review the restored thread scope and stop; no broader write bundle is required inside this thread
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the `src/modules/leagues/statistics` load-stability changes, scoped tests, bundle docs, and journal entries.

## 2026-04-04 - BUNDLE-18 Post-Completion Plan

- Bundle: `BUNDLE-18 Account Auth Release Polish`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: physical-device QA for logout CTA spacing and legal back-button tap targets
- Next recommended step: `BUNDLE-19 Auth Cleanup`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the account/auth release-polish files, scoped tests, bundle docs, and journal entries.

## 2026-04-04 - BUNDLE-19 Post-Completion Plan

- Bundle: `BUNDLE-19 Auth Cleanup`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-20 Auth Deploy Readiness`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the Clerk cleanup, signup placeholder-plan removal, bundle docs, and journal entries. `BUNDLE-20` remains restored as a prepared bundle file only and was not executed in this thread.

## 2026-04-04 - BUNDLE-20 Post-Completion Plan

- Bundle: `BUNDLE-20 Auth Deploy Readiness`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: re-verify live Supabase Auth dashboard, SMTP, and redirect settings only if we need a fresh remote checkpoint from this recovered tree
- Next recommended step: `BUNDLE-21 Auth Signup UX And Public RLS`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the BUNDLE-20 docs, remote checklist, tracked RLS migration, and the local auth-provider recovery scope without touching unrelated post-thread work.

## 2026-04-04 - BUNDLE-21 Post-Completion Plan

- Bundle: `BUNDLE-21 Auth Signup UX And Public RLS`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: re-verify live auth email-template and public-RLS state only if we need a fresh remote checkpoint from this recovered tree
- Next recommended step: `BUNDLE-22 Account Auth Follow-Up And Schema RLS`
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the signup UX/public-RLS files, migration, bundle docs, and scoped tests.

## 2026-04-04 - BUNDLE-22 Post-Completion Plan

- Bundle: `BUNDLE-22 Account Auth Follow-Up And Schema RLS`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: rebuild the app and rerun the final real-device auth smoke if we want a fresh operational confirmation after recovery
- Next recommended step: review the restored thread scope and stop; no further write bundle is required inside this recovery thread
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored the BUNDLE-20/21/22 local artifacts and merged the BUNDLE-22 auth/register fixes without overwriting the later consent additions already present in the repo.

## 2026-04-04 - BUNDLE-24 Post-Completion Plan

- Bundle: `BUNDLE-24 Leagues Predictions Quality Overhaul`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: real-fixture smoke test for market distribution, `3-5` pick diversity, and live `match` vs `referee` labeling
- Next recommended step: review the restored bundle scope on real fixtures and stop; no broader write bundle is required inside this recovery thread
- Scope notes: Recovery-only rerun after accidental local loss in this thread; restored only the `src/modules/leagues/predictions` runtime, targeted prediction docs/tests, and bundle journals without touching unrelated modules. The historical scope migration `supabase/migrations/20260403_0004_predictions_match_scope.sql` was already applied live by the user on `2026-04-03`.

## 2026-04-04 - BUNDLE-24 Post-Completion Plan

- Bundle: `BUNDLE-24 Leagues Predictions Quality Overhaul`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: real-fixture smoke test for explanation readability, market mix after removing `attacks` / `dangerous_attacks` / `crosses`, and live referee surname/title rendering
- Next recommended step: review the finalized prediction cards on real fixtures and stop; no broader write bundle is required inside this thread
- Scope notes: Completion follow-up in the same recovery thread; kept the write scope limited to `src/modules/leagues/predictions`, targeted prediction docs/tests, and append-only bundle journals while adding localized narrative explanations, subtitle removal, and referee-title cleanup.

## 2026-04-04 - BUNDLE-28 Post-Completion Plan

- Bundle: `BUNDLE-28 Core Observability And App-Lib Hygiene`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-29 Homepage Release Surface Cleanup`
- Scope notes: Kept the write scope limited to shared core observability plus the cited dead `app-lib` artifacts; persistence readiness is now success-gated and retryable, analytics context reads real runtime locale/session metadata, and no broader shared-layer cleanup was performed outside the bundle.

## 2026-04-04 - BUNDLE-29 Post-Completion Plan

- Bundle: `BUNDLE-29 Homepage Release Surface Cleanup`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-30 Leagues Hygiene Part 1`
- Scope notes: Kept the work limited to `app/homepage/**`, the cited `winai` and homepage shared files, the legacy header-search relocation, and append-only bundle journals; no new runtime feature flag was added because the bundle only required hiding the unfinished surface and making direct access explicit.

## 2026-04-04 - BUNDLE-29 Post-Completion Plan

- Bundle: `BUNDLE-29 Homepage Release Surface Cleanup`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: implement `WinAI` or decide a later release gate for the restored placeholder tab before production release
- Next recommended step: `BUNDLE-30 Leagues Hygiene Part 1`
- Scope notes: The route-tree hygiene cleanup remains in place, but the `WinAI` tab and placeholder screen were intentionally restored after completion by explicit user direction so future product work can build on the visible entry point.

## 2026-04-04 - BUNDLE-30 Post-Completion Plan

- Bundle: `BUNDLE-30 Leagues Hygiene Part 1`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: optionally align the non-runtime example in `.github/copilot-instructions.md` with the current leagues layout ownership; the stale example was outside this bundle's allowed files
- Next recommended step: `BUNDLE-31 Leagues Quotes / Referee Follow-up`
- Scope notes: Kept the write scope limited to the cited dead leagues shell/test artifacts, the two relocated blueprint markdown files, and append-only bundle journals; no leagues runtime behavior or navigation logic changed.

## 2026-04-04 - BUNDLE-31 Post-Completion Plan

- Bundle: `BUNDLE-31 Leagues Quotes / Referee Follow-up`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-32 Referee And Match Route Polish`
- Scope notes: Kept the write scope limited to `src/modules/leagues/quotes`, `src/modules/leagues/referee`, and append-only bundle journals; the Quotes release path is now centered on the active 3-card runtime flow, while referee results remain lazy-loaded and cache-reused after the first explicit switch to `results`.

## 2026-04-04 - BUNDLE-32 Post-Completion Plan

- Bundle: `BUNDLE-32 Referee And Match Route Polish`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: if product wants zero remaining referee-detail entry points, align the homepage referee search navigation with the same release gate in a later bundle
- Next recommended step: `BUNDLE-33 Repo Hygiene Tail`
- Scope notes: Kept the write scope limited to the referee route gate, pre-match standalone recovery states, the cited markdown-dump cleanup, targeted route tests, and append-only bundle journals; no broader referee feature buildout or match-navigation redesign was added.

## 2026-04-04 - BUNDLE-32 Post-Completion Plan

- Bundle: `BUNDLE-32 Referee And Match Route Polish`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: if product wants zero remaining referee-detail entry points, align the homepage referee search navigation with the same release gate in a later bundle
- Next recommended step: `BUNDLE-33 Repo Hygiene Tail`
- Scope notes: Finalized the bundle on the current branch with explicit route recovery tests, append-only bundle journals, and the archived route-dump notes under `docs/blueprints/routes/`; homepage referee-search navigation remained intentionally out of scope.

## 2026-04-04 - BUNDLE-33 Post-Completion Plan

- Bundle: `BUNDLE-33 Repo Hygiene Tail`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: review any remaining release-audit backlog and choose the next explicit bundle; no further repo-hygiene write scope is required from this tail cleanup
- Scope notes: Kept the write scope limited to the cited root/local artifacts, a minimal archival note under `docs/AUDIT/phases`, `.gitignore`, and append-only bundle journals; no runtime code or broad repo reorganization was performed.

## 2026-04-04 - BUNDLE-33 Post-Completion Plan

- Bundle: `BUNDLE-33 Repo Hygiene Tail`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: review any remaining release-audit backlog and choose the next explicit bundle; no further repo-hygiene write scope is required from this tail cleanup
- Scope notes: Finalized the bundle on the current branch with scoped artifact removals, the archival note under `docs/AUDIT/phases`, `.gitignore` hardening, and append-only bundle journals; no runtime code or broader repo reorganization was performed.

## 2026-04-12 - BUNDLE-34 Post-Completion Plan

- Bundle: `BUNDLE-34 Verification Harness Parity`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: `BUNDLE-35 Navigation And Shared UI Contracts`
- Scope notes: Kept the write scope limited to `jest.setup.ts`, the cited shared/auth/homepage tests, and append-only bundle journals; no homepage/auth/shared runtime component behavior was changed beyond test-harness parity and focused test alignment with the current UI contracts.

## 2026-04-12 - BUNDLE-35 Post-Completion Plan

- Bundle: `BUNDLE-35 Navigation And Shared UI Contracts`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the pre-match compare copy/test mismatch remains outside this bundle's allowed files
- Next recommended step: `BUNDLE-36 Auth Surface Contracts`
- Scope notes: Kept the write scope limited to the cited tab layouts, shared navigation/UI helpers, and append-only bundle journals; route visibility and tab behavior stayed unchanged while the installed navigation contracts, shared list wrapper, and bundle-scope lint debt were aligned to the current runtime/tooling surface.

## 2026-04-12 - BUNDLE-36 Post-Completion Plan

- Bundle: `BUNDLE-36 Auth Surface Contracts`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; remaining repo-wide typecheck failures are outside the auth surface files allowed by this bundle
- Next recommended step: `BUNDLE-37 Homepage Duels And Compare Contracts`
- Scope notes: Kept the write scope limited to the touched auth field/button/card wrappers, `RegisterScreen`, `SupabaseAuthProvider`, focused auth tests, and append-only bundle journals; the runtime signup and consent behavior stayed intact while the auth surface contracts were aligned to the current typing and lint expectations.

## 2026-04-12 - BUNDLE-37 Post-Completion Plan

- Bundle: `BUNDLE-37 Homepage Duels And Compare Contracts`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the bundle document should later replace the non-existent validation path `src/modules/match/upcoming/compare/__tests__/useCompareFlow.test.tsx` with the existing focused duels hook suite
- Next recommended step: `BUNDLE-38 Match Data Contracts And Supabase Types`
- Scope notes: Kept the write scope limited to `src/modules/homepage/duels`, `src/modules/match/upcoming/compare`, their targeted tests, and append-only bundle journals; no compare UX redesign or unrelated upcoming match surfaces were changed while the duels/compare contracts were aligned to current typing, test, and lint expectations.

## 2026-04-12 - BUNDLE-38 Post-Completion Plan

- Bundle: `BUNDLE-38 Match Data Contracts And Supabase Types`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; if a future schema refresh exposes `frequent_lineups` in generated Supabase types, the raw-query bridge in the officials service can be collapsed back onto the generated relation surface after a real `supabase:types` regeneration
- Next recommended step: `BUNDLE-39 Team Player Overview Contracts`
- Scope notes: Kept the write scope limited to the allowed completed/upcoming match-data directories, their targeted tests, and append-only bundle journals; `src/types/supabase.ts` was intentionally left unchanged because the current generated schema surface does not expose `frequent_lineups`, so the bundle was closed by aligning code/tests to the real typed contract instead of patching local generated types.

## 2026-04-12 - BUNDLE-39 Post-Completion Plan

- Bundle: `BUNDLE-39 Team Player Overview Contracts`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the remaining repo-wide typecheck failures stay confined to `src/core/__tests__/queryClient.persistence.test.ts`, `src/modules/homepage/today/__tests__/persist.spec.ts`, and `src/modules/leagues/referee/__tests__/useReferees.test.tsx`
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle outside the team/player cluster
- Scope notes: Kept the write scope limited to the touched `src/modules/team/**` and `src/modules/player/**` contract/test surfaces plus append-only bundle journals; no unrelated navigation/auth/homepage cleanup or Supabase schema regeneration work was pulled into this bundle.

## 2026-04-12 - BUNDLE-40 Post-Completion Plan

- Bundle: `BUNDLE-40 Zero Warning Sweep`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; repo-wide lint is now green and no additional warning cleanup remains for the files touched by this bundle
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle outside the lint-zeroing sweep
- Scope notes: Kept the write scope limited to lint-reported `app/**` and `src/**` files plus append-only bundle journals; no lint rule was disabled and no broader runtime redesign was introduced beyond lint-safe refactors.

## 2026-04-13 - BUNDLE-41 Post-Completion Plan

- Bundle: `BUNDLE-41 Global Verification And Exit Cleanliness`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the repo-wide verification trio now finishes green and the normal Jest command exits on its own on the current tree
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle; the global verification gate is no longer the blocking item
- Scope notes: Kept the write scope limited to files directly required by `npm run typecheck`, `npm run lint`, and `npm run test`, plus append-only bundle journals; no lint/typecheck strictness was lowered and `test:force` remained diagnostic-only rather than the final success criterion.

## 2026-04-13 - BUNDLE-42 Post-Completion Plan

- Bundle: `BUNDLE-42 Root Docs And Identity Hygiene`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; wider legacy `compare_teams` env/flag/workflow naming remains outside the allowed files if we want a future repo-wide terminology sweep
- Next recommended step: `BUNDLE-43 Module Tooling Simplification`
- Scope notes: Kept the write scope limited to `README.md`, `package.json`, the allowed active docs/comments, `docs/Critical_points.md`, and append-only bundle journals. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle was executed against the explicit bundle contract plus the current Codex journals instead of inventing missing audit context.

## 2026-04-13 - BUNDLE-43 Post-Completion Plan

- Bundle: `BUNDLE-43 Module Tooling Simplification`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; if we later want zero remaining legacy module-tsconfig mentions, the allowed files would need to expand to historical ADR docs and GitHub workflow path triggers that still reference retained root configs
- Next recommended step: `BUNDLE-44 Eslint And Type Hardening Tail`
- Scope notes: Kept the write scope limited to module tooling/docs plus append-only journals. Removed the legacy alias wrapper and `23` redundant root module tsconfigs, kept the `11` root module tsconfigs still referenced by existing workflows or sentinels, and did not rewrite `.github/workflows/**` or historical ADRs outside the bundle contract.

## 2026-04-13 - BUNDLE-44 Post-Completion Plan

- Bundle: `BUNDLE-44 Eslint And Type Hardening Tail`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none`
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle; the repo no longer depends on the temporary lint/type tail exceptions covered by `BUNDLE-44`
- Scope notes: Kept the write scope limited to `.eslintrc.cjs`, the cited `app/**` and `src/**` runtime debt pockets, the focused test files needed to remove now-unused lint suppressions, `src/types/assets.d.ts`, and append-only journals. Reused the base `tsconfig.json` parser project for `src/modules/leagues/performance` because the legacy dedicated module tsconfig was already removed by the prior tooling bundle, and did not lower any lint/type rule to keep the repo green.

## 2026-04-14 - BUNDLE-45 Post-Completion Plan

- Bundle: `BUNDLE-45 Root Layout And Effect Decomposition`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the heaviest root-layout and hotspot effect chains covered by the bundle are now split into dedicated helpers without changing runtime behavior
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle from the decomposition/hardening tail
- Scope notes: Kept the write scope limited to `app/_layout.tsx`, new `app/components/root-layout/**` helpers, the cited hotspot hooks/screens plus adjacent helper hooks required for the extraction, and append-only journals. Validation stayed focused on the existing hotspot tests, `npm run lint`, and `npm run typecheck -- --pretty false`. The skill’s referenced `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` source was still not present in the repo, so the operative contract remained the bundle file plus the current Codex journals.

## 2026-04-14 - BUNDLE-46 Post-Completion Plan

- Bundle: `BUNDLE-46 Supabase Workspace Hygiene`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the tracked Supabase workspace now has an explicit local baseline and no active Clerk-era function remnants
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle after the Supabase workspace cleanup
- Scope notes: Kept the write scope limited to `supabase/config.toml`, `supabase/README.md`, the allowed `supabase/functions/clerk-*` stubs, and append-only journals. The local workspace contract now centers on `npx supabase start`, `npx supabase db reset`, and the remaining `delete-account` edge function, while remote type generation stays documented as a separate `SUPABASE_PROJECT_ID`-driven workflow. The skill’s referenced `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` file was still absent, so the bundle contract plus current journals remained the operative source of truth.

## 2026-04-14 - BUNDLE-47 Post-Completion Plan

- Bundle: `BUNDLE-47 Async And Error Hygiene Tail`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; the touched async persistence and hydration paths now use a shared best-effort contract and readable `async/await` orchestration instead of scattered silent catches or chained promises
- Next recommended step: review the remaining release-audit backlog and choose the next explicit cleanup bundle after this async/error tail sweep
- Scope notes: Kept the write scope limited to runtime files in `app/**` and `src/**` that still contained the cited silent-catch or `.then(...)` debt, plus append-only journals. Introduced `src/core/utils/bestEffort.ts` as the shared local helper for intentionally non-blocking async paths, kept user-visible behavior unchanged, and validated via focused async/error tests plus repo-wide lint/typecheck. The skill’s referenced `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` source was still absent in the current tree, so the operative source of truth remained the bundle file plus the Codex journals.

## 2026-04-14 - BUNDLE-48 Post-Completion Plan

- Bundle: `BUNDLE-48 Copy And I18n Consistency`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: `none` inside bundle scope; broader repo-wide copy normalization beyond the touched bootstrap/auth/shared surfaces remains outside this bundle if we want a later global i18n sweep
- Next recommended step: review the remaining release-audit backlog and choose the next explicit bundle after this copy/i18n consistency cleanup
- Scope notes: Kept the write scope limited to `app/_layout.tsx`-adjacent bootstrap components, `src/core/auth/errors.ts`, `src/core/i18n/**/*`, the touched auth runtime component with remaining hardcoded copy, focused auth/i18n tests, and append-only bundle journals. The skill’s referenced `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` source was still absent in the current tree, so the operative contract remained the active bundle file plus the Codex journals.

## 2026-04-22 - SQL Bundle League Research Player Droughts Post-Completion Plan

- Bundle: `league-research-player-droughts-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload bytes/query latency against a local/staging database with representative data for `search_research_players`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `player-synopsis-superpowers-sql`, the next SQL refactor candidate with order `2` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to the league research service/test surface, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL returns factual rows only; Dicebear fallbacks, date formatting, UI mapping, analytics, and error presentation remain in TypeScript.

## 2026-04-22 - SQL Bundle Player Synopsis Superpowers Post-Completion Plan

- Bundle: `player-synopsis-superpowers-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `player_general_stats` rows for `get_player_superpowers`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `predictions-fixture-team-packs-sql`, the next SQL refactor candidate with order `3` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to the player synopsis superpowers service/test surface, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL returns factual rank data only; localized copy, stat labels, role translation, dedupe, and UI ordering remain in TypeScript.

## 2026-04-23 - SQL Bundle Prediction Fixture Team Packs Post-Completion Plan

- Bundle: `predictions-fixture-team-packs-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative fixture history for `get_prediction_fixture_team_packs`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `predictions-player-candidate-packs-sql`, the next SQL refactor candidate with order `4` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/predictions`, targeted predictions docs/tests, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL returns fixture/team/referee facts only; player candidates/packs, engine scoring, selector logic, and localized reasoning remain in TypeScript.

## 2026-04-23 - SQL Bundle Prediction Player Candidate Packs Post-Completion Plan

- Bundle: `predictions-player-candidate-packs-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative lineup and player match history for `get_prediction_fixture_player_packs`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `league-referee-rpc-alignment`, the next SQL refactor candidate with order `5` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/predictions`, targeted predictions docs/tests, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL now returns player candidate source plus prior/recent player facts; team packs, engine scoring, selector logic, and localized reasoning remain in TypeScript.

## 2026-04-23 - SQL Bundle Referee RPC Alignment Post-Completion Plan

- Bundle: `league-referee-rpc-alignment`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative referee/fixture history for `referees_by_league` and `referee_results_by_league`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `league-player-statistics-dataset-sql`, the next SQL refactor candidate with order `6` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/referee`, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL now returns referee list facts plus aggregated result percentages; sorting, view toggles, league-average cards, localized copy, and route gating remain in TypeScript.

## 2026-04-23 - SQL Bundle League Player Statistics Dataset Post-Completion Plan

- Bundle: `league-player-statistics-dataset-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `player_general_stats` rows for `get_league_player_statistics_dataset`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `league-team-cross-averages-sql`, the next SQL refactor candidate with order `7` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/statistics`, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL now returns factual player/team/stat rows plus per-category sample and minimum-match flags; modal UX, localized copy, team statistics flow, and section rendering remain in TypeScript.

## 2026-04-24 - SQL Bundle League Team Cross Averages Post-Completion Plan

- Bundle: `league-team-cross-averages-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative completed fixtures and `match_statistics` rows for `get_league_team_cross_averages`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `league-quotes-open-fixtures-with-odds-sql`, the next SQL refactor candidate with order `8` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/statistics`, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL now returns factual team/sample/cross-average rows for completed fixtures in one league; category sorting, retry flows, fallback branding, localized copy, and the rest of the team statistics surface remain in TypeScript.

## 2026-04-24 - SQL Bundle League Quotes Open Fixtures With Odds Post-Completion Plan

- Bundle: `league-quotes-open-fixtures-with-odds-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `fixtures` and `premium_odds` rows for `get_league_open_fixtures_with_odds`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `player-form-matches-sql`, the next SQL refactor candidate with order `9` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/quotes`, generated Supabase function typing, one additive migration, and append-only/candidate-status docs. The SQL now returns only factual open fixtures that currently have available odds; market/category localization, quote ranking, analytics, and the rest of the quotes surface remain in TypeScript.

## 2026-04-24 - SQL Bundle Player Form Matches Post-Completion Plan

- Bundle: `player-form-matches-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `fixtures`, `lineups`, `player_stats_match`, and `sidelined` rows for `get_player_form_matches`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `team-overview-read-model-sql`, the next SQL refactor candidate with order `10` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/player/form`, one additive migration, generated Supabase function typing, the small shared/typecheck helpers needed to keep `player-form` verification green, and append-only/candidate-status docs. The SQL now returns only factual match/appearance inputs; appearance labels, injury translation, UI mapping, and localized copy remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-24 - SQL Bundle Team Overview Read Model Post-Completion Plan

- Bundle: `team-overview-read-model-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `fixtures`, `player_general_stats`, `team_general_stats`, `team_home_stats`, `team_away_stats`, `team_last10_*`, and `team_last5_*` rows for `get_team_overview`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `player-synopsis-summary-read-model-sql`, the next SQL refactor candidate with order `11` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/team/overview`, one additive migration, generated Supabase function typing, and append-only/candidate-status docs. The SQL now returns factual overview aggregates only; form dots, performance labels, insight copy/i18n, and UI rendering remain in TypeScript. `next match` stayed outside the read model as the only motivated secondary query. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-24 - SQL Bundle Player Synopsis Summary Read Model Post-Completion Plan

- Bundle: `player-synopsis-summary-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `player_general_stats`, `fixtures`, and `sidelined` rows for `get_player_synopsis_summary`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `player-stat-highlights-ranks-sql`, the next SQL refactor candidate with order `12` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/player/synopsis`, one additive migration, generated Supabase function typing, the small player-synopsis type/test helpers required to keep the module verification green, and append-only/candidate-status docs. The SQL now returns factual synopsis aggregates only; superpowers, position ratings, pro/contro logic, localized copy, and UI rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-25 - SQL Bundle Player Stat Highlights Ranks Post-Completion Plan

- Bundle: `player-stat-highlights-ranks-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `player_*_stats` and per90 rows for `get_player_rank_facts`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `league-matchday-read-model-sql`, the next SQL refactor candidate with order `13` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/player/statistics`, one additive migration, and append-only/candidate-status docs. The SQL returns factual rank data only; field selection, cache keys, highlight set mapping, localized stat labels, and UI rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-25 - SQL Bundle League Matchday Read Model Post-Completion Plan

- Bundle: `league-matchday-read-model-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `fixtures`, `teams`, `referees`, and shootout `events` rows for `get_league_matchday`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `team-roster-read-model-sql`, the next SQL refactor candidate with order `14` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/leagues/matchday`, one additive migration, generated Supabase function typing, focused tests, and append-only/candidate-status docs. The SQL returns factual round/default/fixture/shootout data only; round labels, i18n, feature flags, navigation, grouping, and UI rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-25 - SQL Bundle Team Roster Read Model Post-Completion Plan

- Bundle: `team-roster-read-model-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `players`, `countries`, `type`, `team_coaches`, and `coaches` rows for `get_team_roster`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `team-ideal-formation-sql`, the next SQL refactor candidate with order `15` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/team/roster`, one additive migration, generated Supabase function typing, focused tests, and append-only/candidate-status docs. The SQL returns factual roster, coach, position, country, role, and completeness data only; filters, search, localized labels, analytics, and UI rendering remain in TypeScript. `npm run -s module:test -- team-roster` still needs a runner quoting fix for its regex on Windows, but the same roster test set passed through direct Jest invocation. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-25 - SQL Bundle Team Ideal Formation Post-Completion Plan

- Bundle: `team-ideal-formation-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `lineups`, `fixtures`, and `players` rows for `get_team_ideal_formation`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `homepage-header-search-rpc-alignment`, the next SQL refactor candidate with order `16` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to `src/modules/team/formations`, one additive migration, generated Supabase function typing, focused tests, module README, and append-only/candidate-status docs. The SQL returns factual formation positions and frequency metadata only; localized fallback player text, timeout/abort behavior, analytics, navigation, and field rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-25 - SQL Bundle Homepage Header Search RPC Alignment Post-Completion Plan

- Bundle: `homepage-header-search-rpc-alignment`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `teams`, `players`, and `referees` rows for `home_search_entities`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `route-header-read-models-sql`, the next SQL refactor candidate with order `17` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to homepage search services/UI/i18n, the shared legacy header-search hook, one additive migration extending the existing RPC, focused tests, and append-only/candidate-status docs. `app/components/Header.tsx` is not currently imported by active routes, but its exported search hook now shares the same read model if reactivated. SQL returns factual entity rows only; routing, localized labels, empty/error presentation, and UI rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-25 - SQL Bundle Route Header Read Models Post-Completion Plan

- Bundle: `route-header-read-models-sql`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, and capture payload/latency against a local/staging database with representative `teams`, `players`, `leagues`, `fixtures`, `league_teams`, `standings`, and `events` rows for `get_team_header`, `get_player_header`, `get_league_header`, and `get_match_header`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `home-leagues-color-projection`, the next SQL refactor candidate with order `18` still marked `Da fare` in `docs/codex/sql-refactor-candidates.md`.
- Scope notes: Kept the write scope limited to the four route layout files, one shared route-header adapter module, one additive migration, generated Supabase function typing, focused tests, and append-only/candidate-status docs. SQL returns factual header context only; provider state, competition selection, hidden-league filtering, fallback UX, match market picker state, navigation, i18n, and rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-26 - SQL Bundle Home Leagues Color Projection Post-Completion Plan

- Bundle: `home-leagues-color-projection`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: run Supabase DB lint, `EXPLAIN ANALYZE`, regenerate/verify Supabase types with `SUPABASE_PROJECT_ID`, and capture payload/latency against a local/staging database with representative `leagues`, `countries`, and `league_colors` rows for `home_leagues_with_colors`; no additional local code changes are required inside this bundle scope.
- Next recommended step: `team-shot-heatmap-buckets-sql`, the next SQL refactor candidate with order `19` still marked `Da fare`, but only after measuring real coordinate payload volume.
- Scope notes: Kept the write scope limited to `src/modules/homepage/home`, one additive view migration, generated Supabase view typing, focused homepage tests, and append-only/candidate-status docs. SQL returns league/country/color facts only; hidden league filtering, URL validation, favorites, country grouping, fallback UI, analytics, and rendering remain in TypeScript. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-26 - SQL Bundle Team Shot Heatmap Buckets Post-Measurement Plan

- Bundle: `team-shot-heatmap-buckets-sql`
- Outcome: completed as measured/no-op and journaled in `status.md`
- Open follow-ups: repeat the aggregate measurement when `public.ballcoordinates` contains production/staging coordinate data; only build `get_team_shot_heatmap(team_id, league_ids, season_id, grid_size)` if a representative team/scope reaches at least 2000 valid rows and visual parity can be checked against the current raw-coordinate KDE.
- Next recommended step: no SQL refactor candidate remains `Da fare` in `docs/codex/sql-refactor-candidates.md`; remaining work is residual DB lint, `EXPLAIN ANALYZE`, generated-type verification, and payload/latency checks for already completed bundles when a representative Supabase environment is available.
- Scope notes: Kept the write scope limited to append-only/candidate-status docs. Remote aggregate measurement found `ballcoordinates` has `0` total rows and `0` valid heatmap rows, so this bundle intentionally did not add a migration, RPC, generated type, adapter, or runtime fallback path. The `audit-bundle-executor` skill references `docs/AUDIT/PROJECT_RELEASE_AUDIT.md`, but that file was not present in the current tree, so this bundle used `docs/codex/sql-refactor-candidates.md` plus the Codex journals as the operative source of truth.

## 2026-04-28 - E2E Bundle 01 Legacy Reset Post-Completion Plan

- Bundle: `E2E-BUNDLE-01 Legacy E2E Reset And Tool Decision`
- Outcome: completed and journaled in `status.md`
- Open follow-ups: optionally align stale historical Detox mentions in `.github/copilot-instructions.md`, older ADR/TODO/summary docs, and the `detox_api35` Android AVD preference name in a future docs/tooling hygiene bundle; do not reintroduce Detox scripts or flows without reopening the roadmap decision explicitly.
- Next recommended step: `E2E-BUNDLE-02 E2E Harness And First Smoke`, now that the legacy Detox gate ambiguity has been removed from active package/config/test surfaces.
- Scope notes: Kept the write scope limited to `package.json`, `package-lock.json`, old Detox/E2E files, `docs/testing-taxonomy.md`, and `docs/codex/**` as required by the roadmap bundle. No Supabase credentials, staging account, or E2E data decision was needed for this reset bundle.

## 2026-06-02 - Release Publication Next Plan

- Outcome so far: local release-prep hardening is back in sync and journaled in `status.md`; Expo dependency compatibility is clean except for the expected non-CNG warning.
- Immediate blocker: cleared. EAS production now has `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_SENTRY_DSN`, `EXPO_PUBLIC_APP_ENV`, and secret `SENTRY_AUTH_TOKEN`.
- Next recommended step: run `eas build --platform android --profile production` and `eas build --platform ios --profile production`. The May 2026 failures point to Sentry auth token upload, not to separate Android package or iOS credential issues.
- Verification after successful builds: inspect Android manifest/permissions from the generated artifact, confirm Sentry receives a non-dev event and sourcemaps, run the local Maestro P0 gate against the release candidate if an emulator/device build is available, then proceed with `eas submit --platform android --latest` and `eas submit --platform ios --latest`.
- Scope note: keep `com.winalyze.app` fixed unless the owner explicitly changes bundle/package strategy before store submission; it is already registered on Apple from the May EAS credential flow.

## 2026-06-10 - Leagues Matchday Default Round Windows Next Plan

- Outcome so far: completed locally and journaled in `status.md`; Matchday default selection now uses round date windows in both TypeScript fallback logic and the `get_league_matchday` RPC migration. The matchday read-model/default-round query keys are versioned to bypass stale persisted query payloads after rollout.
- Open follow-ups: run Supabase DB lint and a staging RPC smoke check once a database is reachable. The local `npx supabase db lint --local` attempt was blocked because Postgres on `127.0.0.1:54322` was not running.
- Next recommended step: apply the new migration to the active Supabase environment, then manually verify a completed league opens its last matchday and a live season opens the active multi-day round or the next future round when today falls between rounds.
- Scope note: no UI changes were needed; the Matchday screen continues to consume the existing read model contract.

## 2026-08-24 - Supabase Production Baseline Remediation Plan

- Active prerequisite: `BUNDLE-57 Supabase Production Baseline`; `BUNDLE-56 Prediction Pipeline Access Hardening` remains implemented but cannot be deployed until history replay is reliable.
- Milestone 1: preserve the prior local migrations and exact hosted migration SQL; generate no-op history markers and a schema-only production baseline.
- Milestone 2: prove a repository-local reset, the 24-assertion prediction access pgTAP suite, and database lint against the consolidated chain.
- Milestone 3: run a hosted dry-run, mark only baseline version `20260822165712` as already applied, rerun the dry-run, then deploy only the reference-data seed and approved hardening migration.
- Milestone 4: verify hosted migration alignment, service-role access, client denial, and anonymous REST denial before closing either bundle.
- Recovery boundary: retain schema/roles/history backups and both historical source trees; revert the single baseline history record if reconciliation does not produce the expected dry-run.

## 2026-08-24 - Supabase Baseline And Prediction Access Post-Completion Plan

- Outcome: BUNDLE-57 and BUNDLE-56 completed; hosted/local migration versions are aligned at 94/94 and the final production dry-run is empty.
- Security result: anonymous calibrator REST access now returns HTTP 401 / `42501`; all three prediction pipeline tables have zero client policies/ACLs while service-role CRUD remains intact.
- Immediate next step: validate the 11 database-linter errors with real function calls or bounded fixtures, suppress only proven analyzer limitations, and repair confirmed broken functions through new forward-only migrations.
- CI sequencing: add pull-request local reset/pgTAP/lint gates after the linter block is classified; add a manually approved GitHub production deployment job only after those gates are green. Never expose the database password or service-role key to EAS/mobile builds.

## 2026-08-24 - Database Function Contract Validation Plan

- Active bundle: `BUNDLE-58 Database Function Contract Validation`.
- Milestone 1: map all 11 lint errors to exact definitions, callers, types, and safe runtime probes.
- Milestone 2: classify analyzer-only temporary-table reports separately from confirmed missing-column, type, and table-name defects.
- Milestone 3: implement one forward-only repair migration and focused pgTAP coverage for confirmed defects.
- Milestone 4: fresh reset, both database test suites, lint comparison, hosted dry-run, controlled deployment, and hosted smoke verification.

## 2026-08-24 - Database Function Contract Validation Post-Completion Plan

- Outcome: `BUNDLE-58` completed and deployed; four runtime defects are closed, while all seven remaining temp-table lint diagnostics are covered by successful runtime tests.
- Security result: Codex Security found no issue in the migration diff, and direct anonymous-role probes showed that repaired mutable functions remain unable to cross current invoker-rights dependencies.
- Immediate next step: inventory callers for `refresh_prediction_calibration_buckets`, `settle_prediction_emissions_for_fixture`, and `sync_prediction_ai_settlement_from_emissions`; then revoke inherited `PUBLIC`, `anon`, and `authenticated` EXECUTE privileges if no supported client caller exists.
- Release sequence after RPC hardening: close authentication/entitlement findings, make PR database reset/pgTAP/lint checks deterministic, and only then add a manually approved GitHub Environment deployment job. EAS/mobile must retain only the public Supabase URL and publishable key—never the database password, connection URL, access token, or service-role key.

## 2026-08-24 - Mutable Internal RPC Execute Hardening Post-Completion Plan

- Outcome: `BUNDLE-59` completed and deployed; all 35 internal mutable routines now reject direct client execution while service-role/owner execution and trigger bindings remain intact.
- Database gate status: fresh replay, 52 pgTAP assertions, hosted ACL verification, two Codex Security diff scans, migration alignment, and final dry-run all pass. The seven remaining lint errors are recorded analyzer limitations with runtime counterevidence, not untriaged failures.
- Immediate next step: resume the repository audit at authentication, logout/account deletion, and WinAI entitlement enforcement. These are higher priority than CI automation because automating deployment does not make an insecure application production-ready.
- Automation sequence: after auth/entitlement closure, implement a pull-request database verification workflow and a separate manually approved production deployment workflow; keep EAS limited to public runtime configuration and Sentry/build secrets that cannot grant database administration.

## 2026-08-24 - Auth Session Resilience Post-Completion Plan

- Outcome: `BUNDLE-60` completed locally; logout false-success and malformed callback crash findings are closed with focused fault-injection/hostile-input tests and a zero-finding Codex Security diff scan.
- Immediate next step: correct the two full-suite tests that refer to `20260727190000_research_season_transfer_scope.sql` and `20260727193000_player_rank_facts_typed_metrics.sql`; the actual tracked migrations are `20260727192639` and `20260727193658`.
- Auth boundary after the test checkpoint: select a real production HTTPS domain, implement Apple Universal Links and Android App Links, align Supabase Auth redirect allowlists/email templates, and verify confirmation/recovery on physical devices. Do not mark the custom-scheme finding closed before that evidence exists.
- Security sequence after verified links: make WinAI entitlements server-authoritative and bound the dashboard RPC, then add GitHub Actions database verification and a manually approved production deployment job. EAS must never receive database-owner, database-password, service-role, or Supabase access-token credentials.

## 2026-08-24 - Production Baseline Static-Test Repair Post-Completion Plan

- Outcome: the two obsolete migration-path failures are repaired against the supported `20260822165712` baseline, and full Jest is green at 428 passing suites / 1867 passing tests with one intentional skip.
- Immediate next step: design the verified HTTPS callback boundary. This requires an actual production domain decision and access to publish Apple/Android association documents and update hosted Supabase Auth redirect/template settings; repository-only changes cannot honestly close it.
- Parallel security priority after the domain decision: enforce WinAI entitlements at the server boundary and add explicit pagination/limits to the dashboard RPC before CI is allowed to deploy automatically to production.
