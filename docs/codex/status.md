# Codex Status

## 2026-08-21 - Store Smoke Routing Recovery

- Status: fixed locally; replacement internal builds generated and submitted; real-device confirmation pending.
- The first real iPhone smoke on `1.0.1 (17)` exposed a release blocker: league and match taps from Leagues, Today, Duels, and WinAI landed on the generic `/league` or `/match` fallback screens instead of the selected detail.
- Evidence ruled out the temporary E2E Supabase project and missing bundled route modules: the production build resolves the production environment, and the inspected iOS artifact contains the dynamic league/match routes. The failing entry paths all depended on an intermediate dynamic index followed by a redirect to a concrete top-tab leaf. The exact SDK 57 iOS-native redirect failure was not reproduced locally, so this remains the best-supported mechanism rather than a fully proven framework root cause.
- Commit `592273e5471c0e1e77264a03e9c41effcf97613f` (`fix: route league and match cards to concrete tabs`) now sends every in-app league/match entry directly to `/league/[id]/matchday`, `/match/[id]/compare`, or `/match/[id]/events`; dynamic index redirects remain only for external/deep-link compatibility.
- Validation passed:
  - `npm run typecheck`
  - `npm run lint`
  - full Jest suite: 424 suites and 1837 tests passed, 1 suite and 1 test skipped, 3 snapshots passed
  - `npx expo export --platform all` for Android, iOS, and web
  - `git diff --check`
- Replacement store builds from the fixed commit:
  - iOS `1.0.1 (19)`: EAS build `491bcef0-aeb2-46e0-880d-c1223d06d44e`, submission `28d81651-ff53-4f6c-b4b9-a1aaa15dc379` finished successfully; uploaded to App Store Connect for TestFlight processing.
  - Android `1.0.1 (18)`: EAS build `2496f97a-2a87-41ff-a07c-5feb5da93876`, submission `f035ae72-7631-4d1a-b5e9-2492fcebf7d0` finished successfully on Google Play track `internal` with release status `COMPLETED`.
- iOS build number `18` was consumed by an interrupted local EAS launch before a remote build artifact was created; `19` is the actual replacement binary.
- Release gate: build `17` must not be promoted. Public review remains blocked until the replacement build passes the same real-device navigation smoke (plus the remaining release/Sentry checks).

## 2026-05-10 - Release Publication Prep

- Status: completed locally
- Key changes: Hidden the pricing tab for the free-first release, moved `Account` into the fifth homepage tab slot, defaulted `isPriceEnabled()` to `false`, and removed the obsolete homepage price Maestro performance flow. Renamed the app identity from the initial starter naming to `WinAlyze` across Expo config, Android display/project config, native package namespace, and Maestro app ids, using `com.winalyze.app` as the proposed store identifier. Replaced the loading splash remote starter image with the local WinAlyze logo.
- Repo hygiene: Removed obsolete tracked refactor docs under `docs/ADR`, `docs/TODO`, and `docs/SUMMARY`; deleted stale root refactor notes, generated agent snapshots, old starter-template assets, and the unused starter devtools dependency.
- Release/Sentry: Added `docs/codex/release-readiness-checklist.md`, passed `EXPO_PUBLIC_APP_ENV` through runtime config, and initialized Sentry from the central runtime env so DSN/environment work through Expo `extra` as well as `process.env`.
- Validation:
  - Ran `npx jest --config jest.config.cjs --runInBand --runTestsByPath "app/homepage/(tabs)/__tests__/release-surface.route.test.tsx" "src/core/config/__tests__/env.bootstrap.test.ts"`
  - Ran `node scripts/android-perf-maestro-runner.test.cjs`
  - Ran `node scripts/android-perf-flashlight-runner.test.cjs`
  - Ran `npx expo config --type public --json`
  - Ran `npm run typecheck`
  - Ran `npm run lint`
  - Ran targeted Prettier check on changed non-deleted files
  - Verified the main Android manifest does not request `RECORD_AUDIO`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, or `SYSTEM_ALERT_WINDOW`
- Residual follow-ups: Confirm `com.winalyze.app` is the final App Store Connect / Google Play identifier before first submission; configure EAS production/preview env values and `SENTRY_AUTH_TOKEN`; run a real non-dev Sentry smoke event on a release-like build before store submission.

## 2026-04-03 - BUNDLE-25 Release Config Second Wave

- Status: completed
- AUD-0002: closed. Tracked `.env.*` files no longer contain concrete runtime values, and the repo now documents what stays tracked versus local-only or CI/EAS-managed.
- AUD-0017: closed. The main Android manifest no longer requests legacy broad storage permissions, and `app.json` now blocks `android.permission.RECORD_AUDIO` at the Expo config layer.
- AUD-0018: closed. The repo now commits `eas.json` and documents Expo/EAS as the single supported iOS release path, with owner-managed Expo/Apple dependencies recorded explicitly.
- Validation:
  - Inspected tracked `.env*` files and `.gitignore`
  - Inspected `android/app/src/main/AndroidManifest.xml`
  - Ran `npx expo config --json`

## 2026-04-04 - BUNDLE-26 Testing / Tooling Second Wave

- Status: completed
- Findings closed in bundle scope: `AUD-0008`, `AUD-0012`, `AUD-0013`, `AUD-0014`.
- VS Code tasks now call existing `module:*` scripts instead of missing legacy task targets.
- The repo now has an explicit full-CI coverage profile via `JEST_COVERAGE_PROFILE=full-ci`, and `.github/workflows/ci.yml` uses `npm run test:ci` so repo-wide coverage no longer inherits the previous single-module default by accident.
- `homepage-account` is no longer silently omitted from module verification: `scripts/module-runner.js` now records a temporary documented `testExemption` because the existing account Jest files fail for module-local reasons outside the bundle's allowed files.
- The repo now documents the forward-compatible test taxonomy and coverage policy in `docs/testing-taxonomy.md`, including supported legacy layouts and the no-new-E2E rule.
- Validation:
  - Checked `.vscode/tasks.json` against `package.json` with a Node smoke script and confirmed `5/5` tasks reference existing npm scripts.
  - Ran `npm run module:verify -- homepage-account --skip-lint --skip-typecheck` and confirmed the runner emits the documented exemption instead of silently skipping or failing on missing config.
  - Ran `npx jest --config jest.config.cjs --showConfig` locally and confirmed plain `npm test` resolves with `collectCoverage=false` and no global coverage threshold.
  - Ran `npx jest --config jest.config.cjs --showConfig` with `JEST_COVERAGE_PROFILE=full-ci` and confirmed full-CI coverage is enabled with the global thresholds plus repo-wide module scopes (for example `homepage/duels`, `match/completed/ball-coordinates`, and `team/overview`) rather than a single default scope.

## 2026-04-04 - BUNDLE-27 Auth Consent And Test Gate

- Status: completed
- Findings closed in bundle scope: `AUD-0021`, `AUD-0023`.
- Signup now requires an explicit legal-consent checkbox before submission, and the register screen links to public auth-scoped legal pages that mirror the exact published website content for `https://winalyze.it/terms/`, `https://winalyze.it/privacy/`, and `https://winalyze.it/gioco-responsabile/`, with an additional `Apri sul sito` link for the web source-of-truth.
- Signup consent is now recorded through the real Supabase auth signup metadata channel (`auth.signUp(..., { options: { data } })`) with an observable `legal_consent` payload containing acceptance timestamp, source, document routes, and published source URLs. No fake repo-only persistence was added.
- The auth module now has a focused automated regression gate covering the highest-risk bundle paths: register consent gating plus metadata wiring, auth error-message mapping, and deep-link token parsing used by confirm/reset flows.
- Validation:
  - Ran `npx jest --config jest.config.cjs src/modules/auth/__tests__/RegisterScreen.spec.tsx src/modules/auth/__tests__/mapAuthErrorMessage.test.ts src/modules/auth/__tests__/parseAuthTokens.test.ts --runInBand`
  - Ran `npx eslint "app/auth/legal/privacy.tsx" "app/auth/legal/terms.tsx" "src/modules/auth/constants/legal.ts" "src/modules/auth/components/AuthLegalConsentField.tsx" "src/modules/auth/components/AuthLegalDocumentScreen.tsx" "src/modules/auth/constants/copy.ts" "src/modules/auth/services/schemas.ts" "src/modules/auth/screens/RegisterScreen.tsx" "src/modules/auth/__tests__/RegisterScreen.spec.tsx" "src/modules/auth/__tests__/mapAuthErrorMessage.test.ts" "src/modules/auth/__tests__/parseAuthTokens.test.ts" "src/core/auth/SupabaseAuthProvider.tsx"`

## 2026-04-04 - BUNDLE-27 Auth Consent And Test Gate

- Status: completed
- Findings closed in bundle scope: `AUD-0021`, `AUD-0023`.
- Key changes: Signup now requires explicit legal consent, auth-scoped legal screens mirror the published `terms`, `privacy`, and `gioco responsabile` site content with `Apri sul sito` source links, and signup metadata records the accepted document routes plus published URLs through the real Supabase auth payload.
- Validation:
  - Ran `npx jest --config jest.config.cjs src/modules/auth/__tests__/RegisterScreen.spec.tsx src/modules/auth/__tests__/mapAuthErrorMessage.test.ts src/modules/auth/__tests__/parseAuthTokens.test.ts --runInBand`
  - Ran `npx eslint "app/auth/legal/privacy.tsx" "app/auth/legal/terms.tsx" "app/auth/legal/gioco-responsabile.tsx" "src/modules/auth/constants/legal.ts" "src/modules/auth/constants/legalContent.ts" "src/modules/auth/components/AuthLegalConsentField.tsx" "src/modules/auth/components/AuthLegalDocumentScreen.tsx" "src/modules/auth/constants/copy.ts" "src/modules/auth/screens/RegisterScreen.tsx" "src/modules/auth/__tests__/RegisterScreen.spec.tsx" "src/modules/auth/__tests__/mapAuthErrorMessage.test.ts" "src/modules/auth/__tests__/parseAuthTokens.test.ts" "src/core/auth/SupabaseAuthProvider.tsx"`
  - Verified signup remains blocked until the consent checkbox is selected, the consent text links to the auth legal routes, and the recorded `legal_consent` payload contains real published source URLs.
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-01 Release Hardening

- Status: completed
- Findings closed in bundle scope: `AUD-0009`, `AUD-0015`, `AUD-0016`.
- Key changes: Restored Android release signing to external `WINALYZE_RELEASE_*` inputs instead of `signingConfigs.debug`, realigned the main Android deep-link scheme to `winalyze` to match `app.json`, and confirmed `SYSTEM_ALERT_WINDOW` stays out of the main manifest while remaining debug-only.
- Validation:
  - Ran `android\\gradlew.bat :app:help`
  - Verified `android/app/build.gradle` defines `signingConfigs.release` from external `WINALYZE_RELEASE_*` values and no longer assigns `signingConfigs.debug` to the `release` build when release credentials are present
  - Verified `android/app/src/main/AndroidManifest.xml` contains `android:scheme="winalyze"` and does not contain `SYSTEM_ALERT_WINDOW`
  - Verified `android/app/src/debug/AndroidManifest.xml` and `android/app/src/debugOptimized/AndroidManifest.xml` still contain `SYSTEM_ALERT_WINDOW`
- Residual follow-ups: External release signing values for `WINALYZE_RELEASE_*` still need to be provided outside the repo.

## 2026-04-04 - BUNDLE-04 Match Thin Route Resolver

- Status: completed
- Findings closed in bundle scope: `AUD-0041`.
- Key changes: Restored the shared `fixtureId -> real team identity` resolver for standalone match thin routes, removed the dummy `fixtureId` home/away assignments from the affected wrappers, and gated screen mount behind explicit loading/error resolution so unresolved fixtures no longer degrade to fake or blank team behavior.
- Validation:
  - Ran static scan for the old fake-id patterns under `app/match/**`
  - Ran `npx eslint "app/match/completed/[id]/events/index.tsx" "app/match/completed/[id]/formations/index.tsx" "app/match/upcoming/[id]/ball-coordinates/index.tsx" "src/modules/match/shared/FixtureTeamsResolver.tsx" "src/modules/match/shared/__tests__/FixtureTeamsResolver.test.tsx"`
  - Ran `$env:JEST_COVERAGE_SCOPE='src/modules/match/shared'; npx jest --config jest.config.cjs --ci --runInBand --detectOpenHandles --forceExit --testPathPattern=src/modules/match/shared/__tests__/FixtureTeamsResolver.test.tsx`
  - Verified `npx tsc --noEmit --pretty false` reported no errors in the restored `BUNDLE-04` files when filtered to the bundle scope
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-03 Match Completed Error Contract

- Status: completed
- Findings closed in bundle scope: `AUD-0042`.
- Key changes: Restored the explicit `success | empty | error` result contract for match-completed `events` and `statistics`, so technical client/query/parse/timeout failures no longer downgrade to success-like `[]` and both tabs render retryable error UI while preserving semantic empty states only for real no-data cases.
- Validation:
  - Ran `npx eslint "src/modules/match/completed/shared/queryContract.ts" "src/modules/match/completed/events/services/getMatchEvents.ts" "src/modules/match/completed/events/hooks/useMatchEvents.ts" "src/modules/match/completed/events/screens/MatchEventsTabScreen.tsx" "src/modules/match/completed/events/types/index.ts" "src/modules/match/completed/statistics/services/getMatchStatistics.ts" "src/modules/match/completed/statistics/hooks/useMatchStatistics.ts" "src/modules/match/completed/statistics/screens/MatchStatisticsTabScreen.tsx" "src/modules/match/completed/statistics/types/index.ts"`
  - Verified the restored `BUNDLE-03` tests and touched bundle files distinguish `error` from `empty`, and no technical error branch in the restored services returns `[]` as a success substitute
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-06 CI Recovery

- Status: completed
- Findings closed in bundle scope: `AUD-0010`, `AUD-0011`.
- Key changes: Restored the six CI workflows repaired in this thread so they use the current `module:typecheck`, `module:lint`, and `module:test` entrypoints, and removed `jest-junit` usage from the repaired workflow set instead of depending on an absent reporter package.
- Validation:
  - Verified every `npm run ...` reference in the repaired workflows resolves from `package.json`
  - Verified the repaired workflows no longer reference `jest-junit`
  - Ran local smoke commands for the repaired `module:*` workflow entries
- Residual follow-ups: Unrelated pre-existing module failures can still surface when the repaired workflows execute, but the immediate missing-script and missing-reporter failures covered by `AUD-0010` and `AUD-0011` are restored.

## 2026-04-04 - BUNDLE-05 Leagues Routing Flags

- Status: completed
- Findings closed in bundle scope: `AUD-0038`.
- Key changes: Restored the existing `leagues_quotes` and `leagues_search` enforcement at leagues tab registration and direct-route runtime boundaries, so disabled `quotes` and `research` routes no longer mount their live screens and a focused route-level regression test now covers the OFF/ON behavior.
- Validation:
  - Ran `npx eslint "app/league/[id]/(tabs)/_layout.tsx" "app/league/[id]/(tabs)/quotes.tsx" "app/league/[id]/(tabs)/research.tsx" "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Ran `$env:JEST_COVERAGE_SCOPE='app/league/[id]/(tabs)'; npx jest --config jest.config.cjs --runInBand --runTestsByPath "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Verified `quotes` and `research` tabs disappear when their flags are OFF and direct route access renders an explicit disabled fallback instead of mounting the live screens.
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-07 Env Bootstrap Enforcement

- Status: completed
- Findings closed in bundle scope: `AUD-0025`.
- Key changes: Restored centralized runtime env bootstrap enforcement in `app/_layout.tsx`, added cached `bootstrapEnv()` plus `EnvBootstrapError` handling in `src/core/config/env.ts`, made `src/core/supabase/client.ts` depend on validated env instead of degrading to a `null` client path, and restored the focused bundle tests for env bootstrap and Supabase initialization.
- Validation:
  - Ran `npx eslint "app/_layout.tsx" "src/core/config/env.ts" "src/core/supabase/client.ts" "src/core/auth/SupabaseAuthProvider.tsx" "src/core/config/__tests__/env.bootstrap.test.ts" "src/core/supabase/__tests__/client.test.ts"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/core/config/__tests__/env.bootstrap.test.ts" "src/core/supabase/__tests__/client.test.ts"`
  - Ran `npx tsc --noEmit --pretty false` and confirmed the remaining failures are outside the `BUNDLE-07` files
  - Verified `app/_layout.tsx` runs `bootstrapEnv()` before `initSupabaseClient()`, `initQueryClientPersistence()`, and provider mount, and verified `src/core/supabase/client.ts` no longer initializes at module load or returns `null` when required env is missing.
- Residual follow-ups: Repo-wide `npx tsc --noEmit --pretty false` may still surface unrelated pre-existing errors outside this bundle scope; the recovery run keeps those out of scope.

## 2026-04-04 - BUNDLE-08 Homepage Error Contract

- Status: completed
- Findings closed in bundle scope: `AUD-0029`.
- Key changes: Restored the localized homepage `success | empty | error` query contract for `home`, `today`, and `duels`, so technical client/query/validation/exception failures no longer degrade to success-like `[]`, valid empty states remain empty, and `useTodayMatches` no longer emits success telemetry on upstream technical failure.
- Validation:
  - Ran `npx eslint "src/modules/homepage/shared/index.ts" "src/modules/homepage/shared/queryContract.ts" "src/modules/homepage/home/services/getLeagues.ts" "src/modules/homepage/today/services/queries.ts" "src/modules/homepage/duels/services/queries.ts" "src/modules/homepage/home/__tests__/getLeagues.test.ts" "src/modules/homepage/home/__tests__/useLeagues.test.tsx" "src/modules/homepage/home/__tests__/HomeScreen.favorites.test.tsx" "src/modules/homepage/today/__tests__/fetchTodayMatches.spec.ts" "src/modules/homepage/today/__tests__/useTodayMatches.spec.tsx" "src/modules/homepage/duels/__tests__/services.queries.test.ts" "src/modules/homepage/duels/__tests__/useLeaguesAndTeams.spec.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --runTestsByPath "src/modules/homepage/home/__tests__/getLeagues.test.ts" "src/modules/homepage/home/__tests__/useLeagues.test.tsx" "src/modules/homepage/home/__tests__/HomeScreen.favorites.test.tsx" "src/modules/homepage/today/__tests__/fetchTodayMatches.spec.ts" "src/modules/homepage/today/__tests__/useTodayMatches.spec.tsx" "src/modules/homepage/today/__tests__/TodayScreen.spec.tsx" "src/modules/homepage/duels/__tests__/services.queries.test.ts" "src/modules/homepage/duels/__tests__/useLeaguesAndTeams.spec.tsx" "src/modules/homepage/duels/__tests__/DuelsTeamsScreen.test.tsx" --coverage=false --forceExit`
  - Ran `npx tsc -p tsconfig.module-homepage-home.json --noEmit`, `npx tsc -p tsconfig.module-homepage-today.json --noEmit`, and `npx tsc -p tsconfig.module-homepage-duels.json --noEmit`
  - Verified the remaining typecheck failures are outside the restored bundle logic in `src/modules/homepage/shared/components/HomeTabBar.tsx`, `src/modules/match/upcoming/combined-formations/__tests__/services.adapters.test.ts`, `src/modules/match/upcoming/officials/**/*`, and `src/shared/i18n/country.ts`
  - Verified `src/modules/homepage/home/services/getLeagues.ts`, `src/modules/homepage/today/services/queries.ts`, and `src/modules/homepage/duels/services/queries.ts` no longer contain technical `return []` fallback paths
- Residual follow-ups: Pre-existing typecheck failures still block clean module `tsc` runs for homepage and duels, but they remain outside `BUNDLE-08` scope.

## 2026-04-04 - BUNDLE-09 Price Release Gating

- Status: completed
- Findings closed in bundle scope: `AUD-0032`.
- Key changes: Restored the release-safe pricing behavior for this bundle so the pricing surface stays informational-only, `PriceScreen` explicitly states subscriptions are unavailable in this release, `PlanCard` renders disabled `Non disponibile` CTAs, and `src/modules/homepage/price/services/queries.ts` no longer exposes fake checkout-enabled runtime data or fake checkout navigation analytics.
- Validation:
  - Ran `npm run module:verify -- homepage-price`
  - Verified no `trackNavigateCheckout` or `Price.Navigate.Checkout` reference remains under `src/modules/homepage/price`
  - Verified runtime pricing files under `src/modules/homepage/price` no longer set `checkoutEnabled: true`
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-12 Permanent Account Deletion

- Status: completed
- Findings closed in bundle scope: `AUD-0022`.
- Key changes: Restored the in-app permanent account deletion flow with typed `ELIMINA` confirmation, a secure `supabase/functions/delete-account` server-side authority that deletes `profiles` before hard-deleting `auth.users`, and explicit local sign-out cleanup after successful deletion.
- Validation:
  - Ran `npx eslint "src/core/auth/SupabaseAuthProvider.tsx" "src/modules/homepage/account/components/AccountMenu.tsx" "src/modules/homepage/account/screens/AccountScreen.tsx" "src/modules/homepage/account/utils/mapErrorToUserMessage.ts" "src/modules/homepage/account/types/index.ts" "src/modules/homepage/account/__tests__/AccountMenu.flags.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx" "src/modules/homepage/account/__tests__/DeleteAccountModal.spec.tsx"`
  - Ran `$env:JEST_COVERAGE_SCOPE='src/modules/homepage/account'; npx jest --config jest.config.cjs --runInBand --testPathPattern=src/modules/homepage/account/__tests__/DeleteAccountModal.spec.tsx --forceExit`
  - Ran `$env:JEST_COVERAGE_SCOPE='src/modules/homepage/account'; npx jest --config jest.config.cjs --runInBand --testPathPattern=src/modules/homepage/account/__tests__/AccountMenu.flags.spec.tsx --forceExit`
  - Ran `$env:JEST_COVERAGE_SCOPE='src/modules/homepage/account'; npx jest --config jest.config.cjs --runInBand --testPathPattern=src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx --forceExit`
  - Ran `npm run module:verify -- homepage-account`
  - Verified `SUPABASE_SERVICE_ROLE_KEY` and `auth.admin.deleteUser(...)` remain confined to `supabase/functions/delete-account/index.ts`
  - Verified [https://winalyze.it/delete-account/](https://winalyze.it/delete-account/) states account deletion can be requested from the app and remains available as the public support resource
- Residual follow-ups: Final confirmation email remains blocked by missing transactional mail infrastructure; the restored flow reports `confirmationEmailBlocked: 'mail_provider_missing'` instead of faking delivery.

## 2026-04-04 - BUNDLE-13 Account Preferences Stability

- Status: completed
- Findings closed in bundle scope: `user-reported account locale persistence inconsistency`, `user-reported biometric preference reliability gap`.
- Key changes: Restored the thread-scoped account preference changes after accidental local loss by reintroducing reactive locale state via `useLocale()`, live-resolved account/auth copy, the explicit biometric preference card, and per-user biometric persistence plus enable-time biometric confirmation.
- Validation:
  - Ran `npx jest --coverage=false --runInBand --detectOpenHandles --forceExit "src/core/i18n/__tests__/useLocale.test.ts" "src/core/auth/__tests__/biometrics.test.ts" "src/modules/auth/__tests__/copy.dynamic.spec.ts" "src/modules/homepage/account/__tests__/copy.dynamic.spec.ts" "src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.logout.spec.tsx"`
  - Verified the restored account/auth/core bundle scope passed with `7` suites and `10` tests
  - Ran `npx eslint "app/_layout.tsx" "src/core/i18n/index.ts" "src/core/i18n/__tests__/useLocale.test.ts" "src/core/auth/biometrics.ts" "src/core/auth/__tests__/biometrics.test.ts" "src/core/auth/SupabaseAuthProvider.tsx" "src/modules/homepage/account/screens/AccountScreen.tsx" "src/modules/homepage/account/components/BiometricAccessCard.tsx" "src/modules/homepage/account/constants/index.ts" "src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.logout.spec.tsx" "src/modules/homepage/account/__tests__/copy.dynamic.spec.ts" "src/modules/auth/constants/copy.ts" "src/modules/auth/__tests__/copy.dynamic.spec.ts" "src/modules/leagues/matchday/services/queries.ts" "src/modules/leagues/matchday/__tests__/queries.defaultRound.test.ts"`
  - Verified lint passed for the restored account/auth/core files in scope
- Residual follow-ups: Physical-device QA still needed for locale save/revisit and Face ID / Touch ID enable-disable with a saved session.

## 2026-04-04 - BUNDLE-14 Leagues Matchday Default Selection

- Status: completed
- Findings closed in bundle scope: `user-reported leagues matchday default-round selection inconsistency`.
- Key changes: Restored the thread-scoped matchday default-round logic after accidental local loss so the resolver now prefers the round that belongs to the current local calendar day and falls back to the next upcoming round only when today has no fixtures, while preserving domestic-cup `name_round` support.
- Validation:
  - Ran `npx jest --coverage=false --runInBand "src/modules/leagues/matchday/__tests__/queries.defaultRound.test.ts" "src/modules/leagues/matchday/__tests__/MatchdayScreen.test.tsx"`
  - Verified the restored matchday bundle scope passed with `2` suites and `18` tests
  - Ran `npx eslint "app/_layout.tsx" "src/core/i18n/index.ts" "src/core/i18n/__tests__/useLocale.test.ts" "src/core/auth/biometrics.ts" "src/core/auth/__tests__/biometrics.test.ts" "src/core/auth/SupabaseAuthProvider.tsx" "src/modules/homepage/account/screens/AccountScreen.tsx" "src/modules/homepage/account/components/BiometricAccessCard.tsx" "src/modules/homepage/account/constants/index.ts" "src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.logout.spec.tsx" "src/modules/homepage/account/__tests__/copy.dynamic.spec.ts" "src/modules/auth/constants/copy.ts" "src/modules/auth/__tests__/copy.dynamic.spec.ts" "src/modules/leagues/matchday/services/queries.ts" "src/modules/leagues/matchday/__tests__/queries.defaultRound.test.ts"`
  - Verified lint passed for the restored matchday files in scope
- Residual follow-ups: Physical-device QA still needed against real schedules and device timezone changes to confirm the local-day round selection.

## 2026-04-04 - BUNDLE-15 Leagues Statistics Minimum Sample

- Status: completed
- Findings closed in bundle scope: `user-reported per-match league rankings inflated by one-match samples`, `user-reported early-season statistics empty-state ambiguity`, `user-reported duplicate-key warning in "Mostra Altro"`.
- Key changes: Restored the minimum `5`-appearance gate for per-match categories except `total_goals` and `total_assists`, restored the early-season explanatory empty states, and restored composite row keys for category expansion and modal rendering.
- Validation:
  - Ran `npx eslint "src/modules/leagues/statistics/**/*.ts" "src/modules/leagues/statistics/**/*.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --testPathPattern=src/modules/leagues/statistics/__tests__`
- Residual follow-ups: Real-league QA remains recommended for early-season competitions where only `Gol` and `Assist` should surface before the minimum-sample threshold is reached.

## 2026-04-04 - BUNDLE-16 Leagues Statistics Current Team Filter

- Status: completed
- Findings closed in bundle scope: `user-reported transferred players still visible for their former team`, `user-requested team logo before the team name`.
- Key changes: Restored the current-team filter using `players.team_id === player_general_stats.team_id` with a safe fallback for missing provider values, and restored the team logo before the team name in player rows.
- Validation:
  - Ran `npx eslint "src/modules/leagues/statistics/**/*.ts" "src/modules/leagues/statistics/**/*.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --testPathPattern=src/modules/leagues/statistics/__tests__`
- Residual follow-ups: Real-data QA remains recommended for provider lag cases where `players.team_id` updates later than the stats feed.

## 2026-04-04 - BUNDLE-17 Leagues Statistics Timeout Hardening

- Status: completed
- Findings closed in bundle scope: `user-reported cold-load Supabase statement timeout in leagues-statistics`, `user-reported first-load failures on goals and assists after recovery`.
- Key changes: Restored the current-team candidate window cap to `40` and removed the redundant top-category prefetch from `useLeagueStatistics`, keeping the restored filters while reducing first-load query pressure.
- Validation:
  - Ran `npx eslint "src/modules/leagues/statistics/**/*.ts" "src/modules/leagues/statistics/**/*.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --testPathPattern=src/modules/leagues/statistics/__tests__`
- Residual follow-ups: Real-league cold-load QA on heavy competitions remains recommended.

## 2026-04-04 - BUNDLE-18 Account Auth Release Polish

- Status: completed
- Findings closed in bundle scope: `user-reported logout CTA overlapped by the homepage tab bar`, `user-reported legal back buttons rendered above the safe area`, `user-reported logout left the account surface on a demo-like state instead of returning to login`, `day-one account plan and backup-code visibility polish`.
- Key changes: Restored the account release polish after accidental local loss by reintroducing extra logout spacing, safe-area legal wrappers, explicit `/auth/login` replacement after logout, the no-demo profile fallback, the hidden account plan row, backup-codes default OFF, and the scoped Supabase mobile session hardening with `processLock` plus `AppState` auto-refresh control.
- Validation:
  - Ran `npx eslint "app/_layout.tsx" "app/legal/privacy.tsx" "app/legal/terms.tsx" "app/legal/responsible.tsx" "src/core/supabase/client.ts" "src/core/supabase/__tests__/client.test.ts" "src/modules/homepage/account/screens/AccountScreen.tsx" "src/modules/homepage/account/components/ProfileHeaderCard.tsx" "src/modules/homepage/account/components/AccountMenu.tsx" "src/modules/homepage/account/components/ChangeEmailModal.tsx" "src/modules/homepage/account/components/ChangePasswordModal.tsx" "src/modules/homepage/account/services/queries.ts" "src/modules/homepage/account/__tests__/AccountMenu.flags.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx" "src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx" "src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/core/supabase/__tests__/client.test.ts" "src/modules/homepage/account/__tests__/AccountMenu.flags.spec.tsx" "src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx" "src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.menu.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx" "src/modules/homepage/account/__tests__/AccountScreen.logout.spec.tsx"`
  - Verified `AccountScreen` now replaces to `/auth/login`, `ProfileHeaderCard` no longer renders the plan row or demo email fallback, and all three legal routes now mount inside `SafeAreaView` with `edges={['top']}`
- Residual follow-ups: Physical-device QA remains recommended for the logout CTA spacing against the live homepage tab bar and for legal back-button tap targets on real devices.

## 2026-04-04 - BUNDLE-19 Auth Cleanup

- Status: completed
- Findings closed in bundle scope: `thread-scoped Clerk runtime remnants`, `thread-scoped Clerk dependency and edge-function leftovers`, `day-one signup placeholder plan metadata`.
- Key changes: Restored the Supabase-only auth cleanup after accidental local loss by removing the `useClerkAuth` hook export, deleting the four `clerk-*` edge-function remnants, removing Clerk env bootstrap keys and npm dependencies, syncing the lockfile, and removing `plan_id: 'bronze'` from signup while preserving the current publishable-key-aware Supabase bootstrap.
- Validation:
  - Ran `npm install --package-lock-only --ignore-scripts`
  - Ran `npx eslint "src/app-lib/hooks/index.ts" "src/core/config/env.ts" "src/core/config/__tests__/env.bootstrap.test.ts" "src/modules/auth/screens/RegisterScreen.tsx" "src/modules/auth/__tests__/RegisterScreen.spec.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/core/config/__tests__/env.bootstrap.test.ts" "src/modules/auth/__tests__/RegisterScreen.spec.tsx"`
  - Verified no active runtime reference to `useClerkAuth`, `EXPO_USE_CLERK`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, `@clerk/clerk-expo`, `@clerk/shared`, or `plan_id: 'bronze'` remains under `src`, `app`, or `supabase`
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-20 Auth Deploy Readiness

- Status: completed
- Findings closed in bundle scope: `user-directed auth deploy hardening before release`.
- Key changes: Restored the local `BUNDLE-20` artifacts after accidental loss by recovering the deploy-readiness bundle brief, the remote checklist, the tracked auth RLS migration, and the publishable-key-aware auth provider flow that this thread had already landed.
- Validation:
  - Ran `npx eslint src/core/auth/SupabaseAuthProvider.tsx src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/core/auth/errors.ts src/core/auth/__tests__/errors.spec.ts src/core/utils/birthDate.ts src/core/utils/__tests__/birthDate.spec.ts src/app-lib/hooks/useForm.ts src/modules/auth/components/BirthDatePickerDialog.tsx src/modules/auth/components/CountryPickerModal.tsx src/modules/auth/services/countries.ts src/modules/auth/utils/countryPicker.ts src/modules/auth/utils/mapAuthErrorMessage.ts src/modules/auth/screens/RegisterScreen.tsx src/modules/auth/__tests__/countryPicker.spec.ts src/modules/homepage/account/components/BirthDateModal.tsx src/modules/homepage/account/components/ChangeEmailModal.tsx src/modules/homepage/account/components/ChangePasswordModal.tsx src/modules/homepage/account/services/mutations.ts src/modules/homepage/account/utils/mapErrorToUserMessage.ts src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx src/modules/homepage/account/__tests__/ErrorView.spec.tsx "app/league/[id]/(tabs)/_layout.tsx" "app/league/[id]/(tabs)/quotes.tsx" "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath src/core/auth/__tests__/errors.spec.ts src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/core/utils/__tests__/birthDate.spec.ts src/modules/auth/__tests__/countryPicker.spec.ts src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx src/modules/homepage/account/__tests__/ErrorView.spec.tsx "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Verified `docs/codex/bundles/bundle-20-auth-deploy-readiness.md`, `docs/codex/bundle-20-auth-remote-checklist.md`, and `supabase/migrations/20260331_0001_auth_deploy_readiness_rls.sql` were restored from the intact `6c96947` thread snapshot
- Residual follow-ups: Live Supabase Auth dashboard, SMTP, and redirect settings were not re-verified in this local recovery run.

## 2026-04-04 - BUNDLE-21 Auth Signup UX And Public RLS

- Status: completed
- Findings closed in bundle scope: `user-directed auth follow-up after BUNDLE-20`.
- Key changes: Restored the signup UX and public-RLS follow-up after accidental local loss by recovering submit-error clearing in `useForm`, device-country prioritization, country-code-aware auth country data, signup error mapping, and the tracked public-RLS migration/docs from this thread.
- Validation:
  - Ran `npx eslint src/core/auth/SupabaseAuthProvider.tsx src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/core/auth/errors.ts src/core/auth/__tests__/errors.spec.ts src/core/utils/birthDate.ts src/core/utils/__tests__/birthDate.spec.ts src/app-lib/hooks/useForm.ts src/modules/auth/components/BirthDatePickerDialog.tsx src/modules/auth/components/CountryPickerModal.tsx src/modules/auth/services/countries.ts src/modules/auth/utils/countryPicker.ts src/modules/auth/utils/mapAuthErrorMessage.ts src/modules/auth/screens/RegisterScreen.tsx src/modules/auth/__tests__/countryPicker.spec.ts src/modules/homepage/account/components/BirthDateModal.tsx src/modules/homepage/account/components/ChangeEmailModal.tsx src/modules/homepage/account/components/ChangePasswordModal.tsx src/modules/homepage/account/services/mutations.ts src/modules/homepage/account/utils/mapErrorToUserMessage.ts src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx src/modules/homepage/account/__tests__/ErrorView.spec.tsx "app/league/[id]/(tabs)/_layout.tsx" "app/league/[id]/(tabs)/quotes.tsx" "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath src/core/auth/__tests__/errors.spec.ts src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/core/utils/__tests__/birthDate.spec.ts src/modules/auth/__tests__/countryPicker.spec.ts src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx src/modules/homepage/account/__tests__/ErrorView.spec.tsx "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Verified `src/app-lib/hooks/useForm.ts`, `src/modules/auth/components/CountryPickerModal.tsx`, `src/modules/auth/services/countries.ts`, `src/modules/auth/utils/countryPicker.ts`, and `supabase/migrations/20260403_0001_auth_followup_public_rls.sql` were restored into the working tree
- Residual follow-ups: Live auth email-template and remote public-RLS state were not re-verified in this local recovery run.

## 2026-04-04 - BUNDLE-22 Account Auth Follow-Up And Schema RLS

- Status: completed
- Findings closed in bundle scope: `user-directed smoke follow-up after BUNDLE-21`.
- Key changes: Restored the final account/auth follow-up after accidental local loss by merging back the session-safe `change email` / `change password` flow, the picker-based birth-date UX, the minor-gated `quotes` route, the full-schema RLS migration, and the Android datepicker dependency/config while preserving the later auth-consent work already present locally.
- Validation:
  - Ran `npx eslint src/core/auth/SupabaseAuthProvider.tsx src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/core/auth/errors.ts src/core/auth/__tests__/errors.spec.ts src/core/utils/birthDate.ts src/core/utils/__tests__/birthDate.spec.ts src/app-lib/hooks/useForm.ts src/modules/auth/components/BirthDatePickerDialog.tsx src/modules/auth/components/CountryPickerModal.tsx src/modules/auth/services/countries.ts src/modules/auth/utils/countryPicker.ts src/modules/auth/utils/mapAuthErrorMessage.ts src/modules/auth/screens/RegisterScreen.tsx src/modules/auth/__tests__/countryPicker.spec.ts src/modules/homepage/account/components/BirthDateModal.tsx src/modules/homepage/account/components/ChangeEmailModal.tsx src/modules/homepage/account/components/ChangePasswordModal.tsx src/modules/homepage/account/services/mutations.ts src/modules/homepage/account/utils/mapErrorToUserMessage.ts src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx src/modules/homepage/account/__tests__/ErrorView.spec.tsx "app/league/[id]/(tabs)/_layout.tsx" "app/league/[id]/(tabs)/quotes.tsx" "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath src/core/auth/__tests__/errors.spec.ts src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/core/utils/__tests__/birthDate.spec.ts src/modules/auth/__tests__/countryPicker.spec.ts src/modules/homepage/account/__tests__/ChangeEmailModal.spec.tsx src/modules/homepage/account/__tests__/ChangePasswordModal.spec.tsx src/modules/homepage/account/__tests__/ErrorView.spec.tsx "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx"`
  - Ran `npx expo config --json`
  - Ran `npm ls @react-native-community/datetimepicker --depth=0`
  - Verified the targeted recovery scope passed with `8` suites and `28` tests
- Residual follow-ups: Rebuild and rerun the real-device auth smoke from this restored tree if we want a fresh operational confirmation; live Supabase email deliverability was not re-checked in this recovery run.

## 2026-04-04 - BUNDLE-24 Leagues Predictions Quality Overhaul

- Status: completed
- Findings closed in bundle scope: `user-directed predictions market variety follow-up`, `user-directed trivial line floor cleanup`, `user-directed match-vs-referee scope correction`, `user-directed prediction runtime boundary cleanup`.
- Key changes: Restored the `leagues/predictions` overhaul after accidental local loss by reapplying the typed market-registry flow, the `match` scope split for match totals, the role-aware quality-first selector and line floors, the no-auto-backfill hook behavior, the scoped migration/docs, and the targeted prediction tests.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-predictions`
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts`
  - Verified the targeted recovery scope passed with `10` suites and `45` tests
- Residual follow-ups: Real-fixture smoke testing remains recommended to confirm live market distribution and pick quality after the restored bundle; the user already applied `supabase/migrations/20260403_0004_predictions_match_scope.sql` live on `2026-04-03`.

## 2026-04-04 - BUNDLE-24 Leagues Predictions Quality Overhaul

- Status: completed
- Findings closed in bundle scope: `user-directed unsupported attack-market removal`, `user-directed prediction copy readability cleanup`, `user-directed referee surname normalization`, `user-directed referee yellow-card title shortening`.
- Key changes: Finalized the predictions follow-up in the same thread by removing `attacks`, `dangerous_attacks`, and `crosses` from the active market registry, replacing metric-dump explanations with localized technical narrative copy, removing the `Atteso / Conf` subtitle block from prediction cards, resolving referee explanations to surname-only display names instead of numeric ids, and shortening the referee yellow-card title to `Gialli`.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-predictions`
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts src/modules/leagues/predictions/__tests__/PredictionItem.test.tsx`
  - Verified the localized copy and subtitle follow-up passed with `11` suites and `47` tests
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/PredictionItem.test.tsx`
  - Verified the referee surname normalization follow-up passed with `4` suites and `15` tests
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts`
  - Verified the referee yellow-card title follow-up passed with `2` suites and `6` tests
- Residual follow-ups: Real-fixture smoke testing remains recommended to confirm the live readability of the localized explanations and the final market distribution; full market-label localization can stay optional unless product wants translated market names too.

## 2026-04-04 - BUNDLE-28 Core Observability And App-Lib Hygiene

- Status: completed
- Findings closed in bundle scope: `AUD-0026`, `AUD-0027`, `AUD-0028`.
- Key changes: `src/core/queryClient.ts` now marks persistence ready only after a successful restore, logs observable warnings when encryption-key/bootstrap restore paths fail, and no longer leaves transient init failures in a permanently disabled state for later retries. `src/core/analytics/context.ts` now sources locale from the real i18n runtime helper and session metadata from the real Supabase session path by preferring the JWT `session_id` claim with a controlled `user.id` fallback. The dead shared artifacts cited by the audit were removed from runtime-facing `app-lib` paths by deleting `src/app-lib/hooks/useAsyncState.ts`, dropping its barrel export, and removing `src/app-lib/type_name.md`.
- Validation:
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/core/__tests__/queryClient.persistence.test.ts" "src/core/analytics/__tests__/context.test.ts" "src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx"`
  - Ran `npx eslint "src/core/queryClient.ts" "src/core/analytics/context.ts" "src/core/__tests__/queryClient.persistence.test.ts" "src/core/analytics/__tests__/context.test.ts" "src/core/auth/SupabaseAuthProvider.tsx" "src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx" "src/app-lib/hooks/index.ts"`
  - Verified `Get-ChildItem -Recurse 'C:\winalyze\src' -Include *.ts,*.tsx,*.md | Select-String -Pattern 'useAsyncState|type_name\.md'` returned no remaining runtime references
  - Verified the targeted bundle scope passed with `3` suites and `6` tests
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-29 Homepage Release Surface Cleanup

- Status: completed
- Findings closed in bundle scope: `AUD-0030`, `AUD-0031`.
- Key changes: The homepage release navigation no longer exposes the unfinished `WinAI` surface: `app/homepage/(tabs)/_layout.tsx` now hides the route from tab registration, `src/modules/homepage/shared/components/HomeTabBar.tsx` no longer renders a `winai` tab, and direct `/homepage/winai` access now shows an explicit unavailable state with a CTA back to `/homepage/home` instead of the old placeholder screen. The active `app/homepage/**` route namespace was reduced to real route files only by removing the dummy `layouts/*` wrappers and the duplicate `price/index.tsx` compatibility route, while the legacy header search UI was relocated from `app/homepage/search-bar/**` into `src/modules/homepage/shared/search-bar/**`.
- Validation:
  - Ran `npx eslint "app/homepage/(tabs)/_layout.tsx" "app/homepage/(tabs)/winai.tsx" "app/components/Header.tsx" "src/modules/homepage/shared/components/HomeTabBar.tsx" "src/modules/homepage/winai/screens/WinAiScreen.tsx" "src/modules/homepage/shared/search-bar/components/SearchBar.tsx" "src/modules/homepage/shared/search-bar/hooks/useSearch.ts" "src/modules/homepage/shared/search-bar/hooks/index.ts" "src/modules/homepage/shared/search-bar/types/index.ts" "app/homepage/(tabs)/__tests__/release-surface.route.test.tsx"` and confirmed there were no ESLint errors in the bundle scope
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "app/homepage/(tabs)/__tests__/release-surface.route.test.tsx"`
  - Verified `Get-ChildItem 'C:\winalyze\app\homepage' -Recurse -File` now lists only active route files plus the focused route test; no `layouts/*`, `search-bar/**`, or duplicate `price/index.tsx` remain in the release route namespace
  - Verified `app/components/Header.tsx` now imports the header search UI from `src/modules/homepage/shared/search-bar/**`, outside the route tree
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-29 Homepage Release Surface Cleanup

- Status: completed
- Findings closed in bundle scope: `AUD-0031`.
- Key changes: Preserved the completed `app/homepage/**` route-tree cleanup from this bundle by keeping the dummy `layouts/*` wrappers, duplicate `price/index.tsx` route, and route-tree `search-bar/**` artifacts out of the active namespace, while restoring `WinAI` to its pre-cleanup behavior by re-exposing the tab in `app/homepage/(tabs)/_layout.tsx`, re-adding the `winai` entry in `src/modules/homepage/shared/components/HomeTabBar.tsx`, and returning `src/modules/homepage/winai/screens/WinAiScreen.tsx` to the original placeholder screen per explicit user direction.
- Validation:
  - Ran `npx eslint "app/homepage/(tabs)/_layout.tsx" "src/modules/homepage/shared/components/HomeTabBar.tsx" "src/modules/homepage/winai/screens/WinAiScreen.tsx" "app/homepage/(tabs)/__tests__/release-surface.route.test.tsx"` and confirmed there were no ESLint errors in the touched WinAI follow-up files
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "app/homepage/(tabs)/__tests__/release-surface.route.test.tsx"`
  - Verified `Get-ChildItem 'C:\winalyze\app\homepage' -Recurse -File | Select-String -Pattern 'winai'` still shows the active tab route and focused route test while the removed `layouts/*`, duplicate `price/index.tsx`, and route-tree `search-bar/**` files stay absent from `app/homepage/**`
- Residual follow-ups: `WinAI` remains placeholder-only and will still need either real implementation or a future release-gating decision before production release.

## 2026-04-04 - BUNDLE-30 Leagues Hygiene Part 1

- Status: completed
- Findings closed in bundle scope: `AUD-0035`, `AUD-0036`, `AUD-0037`.
- Key changes: Removed the unused `src/modules/leagues/detail/LeagueLayout.tsx` shell so the leagues detail runtime now has a single active layout source under `app/league/[id]/_layout.tsx`. Deleted the noop duplicate `src/modules/leagues/matchday/__tests__/useMatchdayMatches.options.test.ts` while keeping the real `.tsx` behavioral suite. Relocated the blueprint markdown from `src/modules/leagues/newmodule.md` and `app/league/[id].md` into `docs/blueprints/leagues/*` with archival notes so those design references remain available outside the runtime route/module namespaces.
- Validation:
  - Verified `Test-Path` reports `false` for `src/modules/leagues/detail/LeagueLayout.tsx`, `src/modules/leagues/matchday/__tests__/useMatchdayMatches.options.test.ts`, `src/modules/leagues/newmodule.md`, and `app/league/[id].md`, while the relocated docs files under `docs/blueprints/leagues/*` exist
  - Verified `Get-ChildItem 'C:\winalyze\src\modules\leagues\matchday\__tests__' -File | Where-Object { $_.Name -like 'useMatchdayMatches.options.test.*' }` now returns only `useMatchdayMatches.options.test.tsx`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --detectOpenHandles --forceExit --runTestsByPath "src/modules/leagues/matchday/__tests__/useMatchdayMatches.options.test.tsx"`
- Residual follow-ups: The surviving matchday options suite still emits existing React `act(...)` warnings while TanStack Query flushes updates, but the scoped tests pass and that warning cleanup stayed outside this hygiene bundle.

## 2026-04-04 - BUNDLE-31 Leagues Quotes / Referee Follow-up

- Status: completed
- Findings closed in bundle scope: `AUD-0039`, `AUD-0040`.
- Key changes: Removed the legacy Quotes 7-step presenter stack plus its release-gating tests from `src/modules/leagues/quotes`, reduced the module barrel/docs to the active 3-card runtime flow (`match -> category -> market`), and kept the release-facing Quotes surface centered on `QuotesScreen` plus the still-used list/card components. Strengthened `src/modules/leagues/referee/__tests__/useReferees.test.tsx` so the bundle now explicitly proves the heavy results query stays idle in `discipline`, starts on the first explicit switch to `results`, and reuses cached results across later toggles.
- Validation:
  - Ran `npm run module:lint -- leagues-quotes`
  - Ran `npm run module:test -- leagues-quotes`
  - Ran `npm run module:lint -- leagues-referee`
  - Ran `npm run module:test -- leagues-referee`
  - Verified `Get-ChildItem 'C:\winalyze\src\modules\leagues\quotes' -Recurse -File | Select-String -Pattern 'Breadcrumbs|TeamList|PlayerList|StatPicker|BetTypePicker|BookmakersList|QuotesStep|components/steps'` now only surfaces the non-runtime `BookmakersListSchema` name in `services/schemas.ts`, not the removed Quotes presenter stack
- Residual follow-ups: The focused `QuotesScreen` integration suite still emits an existing React `act(...)` warning while TanStack Query flushes async updates, but all scoped tests pass and warning cleanup stayed outside this bundle.

## 2026-04-04 - BUNDLE-32 Referee And Match Route Polish

- Status: completed
- Findings closed in bundle scope: `AUD-0043`, `AUD-0044`, `AUD-0045`.
- Key changes: `/referee/[id]` no longer renders a fake detail placeholder and now shows an explicit unavailable state with recovery actions. The leagues referee tab no longer pushes users into that unfinished route, and the match header no longer exposes a referee-detail CTA from the live match surface. The standalone pre-match wrappers for `analysis`, `compare`, and `officials` now render an explicit recovery state with a CTA back to the canonical `/match/[id]` route when direct access is missing required context instead of returning blank containers. The legacy markdown route dumps `app/match/[id].md`, `app/player/[id].md`, and `app/team/[id].md` were removed from `app/**`, with their ownership notes preserved in `docs/blueprints/routes/legacy-route-dumps.md`.
- Validation:
  - Ran `npx eslint "app/referee/[id]/index.tsx" "app/match/upcoming/[id]/analysis/index.tsx" "app/match/upcoming/[id]/compare/index.tsx" "app/match/upcoming/[id]/officials/index.tsx" "src/app-lib/match/StandaloneRouteRecoveryState.tsx" "src/app-lib/match/MatchHeader.tsx" "src/modules/leagues/referee/screens/RefereeScreen.tsx" "src/modules/leagues/referee/components/RefereeTable.tsx" "app/referee/[id]/__tests__/index.route.test.tsx" "app/match/upcoming/[id]/__tests__/standalone.route.test.tsx" "src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "app/referee/[id]/__tests__/index.route.test.tsx" "app/match/upcoming/[id]/__tests__/standalone.route.test.tsx" "src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx"`
  - Verified `Test-Path -LiteralPath "C:\winalyze\app\match\[id].md"`, `Test-Path -LiteralPath "C:\winalyze\app\player\[id].md"`, and `Test-Path -LiteralPath "C:\winalyze\app\team\[id].md"` all return `false`
- Residual follow-ups: Homepage referee-search entry points still land on the explicit unavailable state because those search surfaces remain outside this bundle's allowed files.

## 2026-04-04 - BUNDLE-32 Referee And Match Route Polish

- Status: completed
- Findings closed in bundle scope: `AUD-0043`, `AUD-0044`, `AUD-0045`.
- Key changes: Finalized the release-safe referee route decision by keeping `/referee/[id]` on an explicit unavailable state, removing the live CTA from the match header, and keeping the leagues referee table on the available in-tab data instead of routing users into an unfinished detail screen. Finalized the standalone pre-match wrappers by centralizing their direct-access recovery state in `src/app-lib/match/StandaloneRouteRecoveryState.tsx`, so incomplete deep links now recover back to `/match/[id]` instead of rendering blank containers. Finalized the route-hygiene cleanup by preserving the removed markdown dump notes in `docs/blueprints/routes/legacy-route-dumps.md` while keeping `app/**` free of the deleted `match`, `player`, and `team` markdown artifacts.
- Validation:
  - Ran `npx eslint "app/referee/[id]/index.tsx" "app/match/upcoming/[id]/analysis/index.tsx" "app/match/upcoming/[id]/compare/index.tsx" "app/match/upcoming/[id]/officials/index.tsx" "src/app-lib/match/StandaloneRouteRecoveryState.tsx" "src/app-lib/match/MatchHeader.tsx" "src/modules/leagues/referee/screens/RefereeScreen.tsx" "src/modules/leagues/referee/components/RefereeTable.tsx" "app/referee/[id]/__tests__/index.route.test.tsx" "app/match/upcoming/[id]/__tests__/standalone.route.test.tsx" "src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "app/referee/[id]/__tests__/index.route.test.tsx" "app/match/upcoming/[id]/__tests__/standalone.route.test.tsx" "src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx"`
  - Verified `Test-Path -LiteralPath "C:\winalyze\app\match\[id].md"`, `Test-Path -LiteralPath "C:\winalyze\app\player\[id].md"`, and `Test-Path -LiteralPath "C:\winalyze\app\team\[id].md"` all return `false`
- Residual follow-ups: Homepage referee-search entry points still land on the explicit unavailable state because those search surfaces remain outside this bundle's allowed files.

## 2026-04-04 - BUNDLE-33 Repo Hygiene Tail

- Status: completed
- Findings closed in bundle scope: `AUD-0003`, `AUD-0006`, `AUD-0007`.
- Key changes: Removed the tracked root/local artifacts `DATABASE AGGIORNATO AL 26.12.25.txt`, `InternalBytecode.js`, `supabase/.temp/cli-latest`, and `.copilot/todo_list.json` from the shared repo surface. Preserved the only useful historical context from the dated SQL dump in `docs/AUDIT/phases/repo-hygiene-tail-artifacts.md` instead of keeping the export itself at repo root. Extended `.gitignore` so `.copilot/`, `supabase/.temp/`, `InternalBytecode.js`, and future root `DATABASE AGGIORNATO AL *.txt` exports stay out of git moving forward.
- Validation:
  - Verified `git status --short -- "DATABASE AGGIORNATO AL 26.12.25.txt" "InternalBytecode.js" "supabase/.temp/cli-latest" ".copilot/todo_list.json"` reports only the expected bundle-scope deletions
  - Verified `git check-ignore -v --no-index -- "DATABASE AGGIORNATO AL 26.12.25.txt" "InternalBytecode.js" "supabase/.temp/cli-latest" ".copilot/todo_list.json"` matches the new `.gitignore` rules
  - Verified `Test-Path "C:\winalyze\docs\AUDIT\phases\repo-hygiene-tail-artifacts.md"` returns `true`
- Residual follow-ups: `none`.

## 2026-04-04 - BUNDLE-33 Repo Hygiene Tail

- Status: completed
- Findings closed in bundle scope: `AUD-0003`, `AUD-0006`, `AUD-0007`.
- Key changes: Finalized the repo-hygiene tail by keeping the tracked root/local artifacts out of the shared repo surface, preserving the SQL dump context in `docs/AUDIT/phases/repo-hygiene-tail-artifacts.md`, and hardening `.gitignore` against the same local files returning to git.
- Validation:
  - Verified `git status --short -- "DATABASE AGGIORNATO AL 26.12.25.txt" "InternalBytecode.js" "supabase/.temp/cli-latest" ".copilot/todo_list.json"` reports only the expected bundle-scope deletions
  - Verified `git check-ignore -v --no-index -- "DATABASE AGGIORNATO AL 26.12.25.txt" "InternalBytecode.js" "supabase/.temp/cli-latest" ".copilot/todo_list.json"` matches the new `.gitignore` rules
  - Verified `Test-Path "C:\winalyze\docs\AUDIT\phases\repo-hygiene-tail-artifacts.md"` returns `true`
- Residual follow-ups: `none`.

## 2026-04-12 - BUNDLE-34 Verification Harness Parity

- Status: completed
- Findings closed in bundle scope: `runtime-theme drift in Jest harness`, `missing react-native-paper Appbar test surface`, `AccountRoute dynamic import incompatibility`, `QueryState raw-text child test`.
- Key changes: Replaced the hand-maintained partial theme mock in `jest.setup.ts` with a full theme derived from the real runtime theme builder, while preserving simple RN-backed `Text` and `Box` shims for tests. Expanded the shared `react-native-paper` mock to cover `Modal` plus `Appbar.Header`, `Appbar.Action`, and `Appbar.Content`, which removes the auth dialog crash and restores homepage/home consumers that depend on `useAppTheme()` tokens such as `breakpoints` and `shadows`. Updated `src/shared/ui/states/__tests__/QueryState.test.tsx` to render valid RN text content, converted `src/modules/homepage/account/__tests__/AccountRoute.guard.spec.tsx` from module-reset dynamic loading to stable static mocks, and aligned `src/modules/auth/__tests__/RegisterScreen.spec.tsx` with the current birth-date picker flow by using a focused test double instead of the old raw-text input interaction.
- Validation:
  - Ran `npx eslint "jest.setup.ts" "src/shared/ui/states/__tests__/QueryState.test.tsx" "src/modules/homepage/account/__tests__/AccountRoute.guard.spec.tsx" "src/modules/auth/__tests__/RegisterScreen.spec.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/shared/ui/states/__tests__/QueryState.test.tsx" "src/modules/homepage/account/__tests__/AccountRoute.guard.spec.tsx" "src/modules/auth/__tests__/RegisterScreen.spec.tsx" "src/modules/homepage/home/__tests__/HomeHeader.test.tsx" "src/modules/homepage/home/__tests__/LoadingState.test.tsx" "src/modules/homepage/home/__tests__/LeagueCard.test.tsx" "src/modules/homepage/home/__tests__/OptimizedHomeGrid.test.tsx"`
  - Verified the bundle-34 validation scope passed with `7` suites, `13` tests, and `0` ESLint errors in touched files
- Residual follow-ups: `none` inside bundle scope; broader typecheck/lint/test debt remains for later bundles.

## 2026-04-12 - BUNDLE-35 Navigation And Shared UI Contracts

- Status: completed
- Findings closed in bundle scope: `sceneContainerStyle` / `sceneStyle` contract drift in homepage-league-match-player-team tab layouts, `HomeTabBar` reliance on `options.href`, `VirtualList` `require()` imports, `provider` / `TabBar` import-order drift, `translations.ts` default-export lint debt.
- Key changes: Updated the touched tab layouts to the option names supported by the installed Expo Router and React Navigation packages, and tightened the leagues/match tab screen option typing so the current contracts no longer widen into invalid style literals. Reworked `HomeTabBar` to derive its visible tabs from the explicit homepage route order instead of `options.href`, while still preserving the same visible tabs and route behavior. `LeagueHeader` and `LeagueTabFrame` now satisfy the current gradient/style tuple types, `VirtualList` is FlatList-backed without `require()` imports while keeping the existing loose wrapper API for current consumers, and the remaining shared UI lint debt in `src/core/theme/provider.tsx`, `src/modules/homepage/shared/components/TabBar.tsx`, and `src/app-lib/translations.ts` is closed.
- Validation:
  - Ran `npx eslint "app/homepage/(tabs)/_layout.tsx" "app/league/[id]/(tabs)/_layout.tsx" "app/match/[id]/(tabs)/_layout.tsx" "app/player/[id]/(tabs)/_layout.tsx" "app/team/[id]/(tabs)/_layout.tsx" "src/modules/homepage/shared/components/HomeTabBar.tsx" "src/modules/homepage/shared/components/TabBar.tsx" "src/app-lib/league/LeagueHeader.tsx" "src/app-lib/league/LeagueTabFrame.tsx" "src/shared/list/VirtualList.tsx" "src/core/theme/provider.tsx" "src/app-lib/translations.ts"`
  - Ran `npm run typecheck -- --pretty false` and verified the remaining global failures no longer include any `BUNDLE-35` file
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "app/homepage/(tabs)/__tests__/release-surface.route.test.tsx" "app/league/[id]/(tabs)/__tests__/routing-flags.route.test.tsx" "app/league/[id]/(tabs)/__tests__/standings.route.test.tsx" "src/modules/homepage/shared/components/__tests__/TabBar.spec.tsx" "src/modules/match/completed/events/__tests__/MatchEventsTabScreen.test.tsx" "src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.test.tsx" "src/modules/player/statistics/__tests__/PlayerStatisticsTabScreen.test.tsx" "src/modules/player/form/__tests__/screens.PlayerFormTabScreen.test.tsx" "src/modules/team/overview/tests/screens/TeamOverviewTabScreen.test.tsx" "src/modules/team/matches/tests/screens/TeamMatchesTabScreen.test.tsx" "src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx" "src/modules/team/roster/tests/RosterTabScreen.test.tsx" "src/modules/team/formations/__tests__/IdealFormationsTabScreen.test.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "app/match/upcoming/[id]/__tests__/standalone.route.test.tsx" "src/modules/match/completed/statistics/__tests__/MatchStatisticsTabScreen.test.tsx"`
- Residual follow-ups: `none` inside bundle scope; an additional exploratory run of `src/modules/match/upcoming/compare/__tests__/PreMatchCompareScreen.test.tsx` still fails on a pre-existing copy expectation mismatch (`Valori Attesi` vs the current `{{stat}}...` placeholder) outside this navigation/shared-UI bundle.

## 2026-04-12 - BUNDLE-36 Auth Surface Contracts

- Status: completed
- Findings closed in bundle scope: `AuthTextField` missing `onFocus` surface, auth component style-order drift, `SupabaseAuthProvider` typed header-object mismatch, focused signup/provider regression coverage in the same cluster.
- Key changes: `src/modules/auth/components/AuthTextField.tsx` now exposes `onFocus?: () => void` on `AuthTextFieldProps` and forwards it to the underlying `TextInput`, so `RegisterScreen` stays aligned with the current signup flow instead of pushing unsupported props into the field wrapper. The touched auth UI files (`AuthTextField`, `AuthSelectField`, `AuthCard`, `AuthPrimaryButton`, and `RegisterScreen`) now build their `StyleSheet` objects inline in-component, which closes the `react-native/sort-styles` failures and removes the false-positive `no-unused-styles` cluster without changing the runtime surface. `src/core/auth/SupabaseAuthProvider.tsx` now builds a string-only headers record for the delete-account Edge Function call, keeping the existing auth safety and request shape while satisfying the current fetch typing. The focused provider regression suite now also covers the delete-account request headers plus local sign-out cleanup.
- Validation:
  - Ran `npx eslint "src/modules/auth/components/AuthTextField.tsx" "src/modules/auth/components/AuthSelectField.tsx" "src/modules/auth/components/AuthCard.tsx" "src/modules/auth/components/AuthPrimaryButton.tsx" "src/modules/auth/screens/RegisterScreen.tsx" "src/core/auth/SupabaseAuthProvider.tsx" "src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx" "src/modules/auth/__tests__/RegisterScreen.spec.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/modules/auth/__tests__/RegisterScreen.spec.tsx" "src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx"`
  - Ran `npm run typecheck -- --pretty false` and verified the remaining global failures no longer include `src/modules/auth/screens/RegisterScreen.tsx`, `src/modules/auth/components/AuthTextField.tsx`, or `src/core/auth/SupabaseAuthProvider.tsx`
- Residual follow-ups: `none` inside bundle scope; broader repo typecheck failures remain in unrelated homepage, match, team, and shared test files outside this auth-surface bundle.

## 2026-04-12 - BUNDLE-37 Homepage Duels And Compare Contracts

- Status: completed
- Findings closed in bundle scope: `duels shortCode contract drift`, `useLeaguesAndTeams.spec.tsx` typing drift, `PreMatchCompareScreen` expected-values test mismatch, `PreMatchCompareScreen.tsx` lint warning debt.
- Key changes: The touched duels tests now provide `shortCode` on team fixtures so the current team contract is respected across component, screen, and flow coverage. The duels hook suites now use per-test `QueryClient` wrappers with explicit unmount/cache cleanup, which keeps the focused hook tests from hanging on query timers while preserving the runtime hook behavior. The pre-match compare screen test now follows the current expected-values rendering path by asserting the active category ring label plus `Partita`, the local compare i18n mock now interpolates `{{stat}}` placeholders, and `PreMatchCompareScreen.tsx` no longer carries the unused-style lint warning in its disabled-state wrapper.
- Validation:
  - Ran `npx eslint "src/modules/homepage/duels/**/*.{ts,tsx}" "src/modules/match/upcoming/compare/**/*.{ts,tsx}" --format stylish`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/modules/homepage/duels/__tests__/DuelsTeamsScreen.test.tsx" "src/modules/homepage/duels/__tests__/useLeaguesAndTeams.spec.tsx" "src/modules/homepage/duels/__tests__/useCompareFlow.test.tsx" "src/modules/match/upcoming/compare/__tests__/PreMatchCompareScreen.test.tsx"`
  - Ran `npm run typecheck -- --pretty false` and verified the remaining global failures no longer include `src/modules/homepage/duels/**` or `src/modules/match/upcoming/compare/**`
- Residual follow-ups: `none` inside bundle scope; the current repo-wide typecheck still fails in unrelated tests under `src/core/__tests__`, `src/modules/homepage/today/__tests__`, `src/modules/leagues/referee/__tests__`, `src/modules/match/completed/ball-coordinates/__tests__`, and `src/modules/match/upcoming/combined-formations/__tests__`.

## 2026-04-12 - BUNDLE-38 Match Data Contracts And Supabase Types

- Status: completed
- Findings closed in bundle scope: `nullable Supabase client test/service drift in completed and upcoming match data`, `frequent_lineups relation/type drift in upcoming officials`, `ball coordinates fixture contract drift`, `official lineup fixture_id type drift`.
- Key changes: Removed the impossible nullable-client fallback branches from the touched completed/upcoming match-data services so they now rely on the strict `getSupabaseClient()` runtime contract instead of legacy `null` guards. Updated the focused service tests to stop modeling a missing Supabase client, aligned ball-coordinates fixtures with the current shot shape by including `goalmouthcoordinates_x|y|z`, and corrected official-lineup test fixtures to use string `fixture_id` values. Reworked `src/modules/match/upcoming/officials/services/fetchFrequentLineups.ts` to query `frequent_lineups` through a narrow raw-client typing layer because the current generated `src/types/supabase.ts` surface does not expose that relation, so no local Supabase type patch/regeneration was applied without real schema evidence.
- Validation:
  - Ran `npx eslint "src/modules/match/completed/ball-coordinates/**/*.{ts,tsx}" "src/modules/match/completed/formations/**/*.{ts,tsx}" "src/modules/match/upcoming/combined-formations/**/*.{ts,tsx}" "src/modules/match/upcoming/officials/**/*.{ts,tsx}" --format stylish`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/modules/match/completed/ball-coordinates/__tests__/components.ShotDetailsModal.test.tsx" "src/modules/match/completed/ball-coordinates/__tests__/shots.utils.test.ts" "src/modules/match/completed/ball-coordinates/__tests__/useShotDetails.test.tsx" "src/modules/match/completed/formations/__tests__/getEvents.services.test.ts" "src/modules/match/completed/formations/__tests__/getLineups.service.test.ts" "src/modules/match/completed/formations/__tests__/getPlayerMatchStats.service.test.ts" "src/modules/match/completed/formations/__tests__/getTeamCoach.service.test.ts" "src/modules/match/upcoming/combined-formations/__tests__/services.adapters.test.ts" "src/modules/match/upcoming/combined-formations/__tests__/services.fetchFrequentLineups.test.ts" "src/modules/match/upcoming/combined-formations/__tests__/services.fetchLineupsWithPlayers.test.ts" "src/modules/match/upcoming/combined-formations/__tests__/services.fetchPlayerStatsAggregates.test.ts" "src/modules/match/upcoming/officials/__tests__/services.test.ts"`
  - Ran `npm run typecheck -- --pretty false` and verified the remaining global failures no longer include `src/modules/match/completed/ball-coordinates/**`, `src/modules/match/completed/formations/**`, `src/modules/match/upcoming/combined-formations/**`, `src/modules/match/upcoming/officials/**`, or `src/types/supabase.ts`
  - Verified no touched match-data service still relies on `if (!supabase)` / `if (!supabaseClient)` nullable-client fallbacks
- Residual follow-ups: `none` inside bundle scope; the repo-wide typecheck still fails in unrelated files under `src/core/__tests__`, `src/modules/homepage/today/__tests__`, `src/modules/leagues/referee/__tests__`, and `src/modules/player/synopsis/screens`.

## 2026-04-12 - BUNDLE-39 Team Player Overview Contracts

- Status: completed
- Findings closed in bundle scope: `team/player competition scope typing drift`, `overview copy/runtime mismatch for "Prossima partita" and "Insight statistici"`, `roster helper client-contract drift`, `team statistics helper test typing drift`, `formations snapshot/a11y drift`, `focused team/player Supabase mock typing drift around __setScenario`.
- Key changes: Tightened `src/modules/team/common/competitionScope.ts` so normalized competition options no longer widen through nullable intermediate values, which removes the type predicate drift shared by the team/player overview surfaces. Aligned `src/modules/team/overview/services/getPerformanceHighlights.ts`, `src/modules/team/roster/services/getRoster.ts`, and `src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx` to the current runtime contracts by removing stale nullable-client typing, narrowing overview performance rows to the metrics actually used, and making synopsis loading state derivation explicit for ratings/superpowers arrays. Updated the focused team/overview/matches tests to cast mocked Supabase clients locally instead of weakening the shared client contract, refreshed the current runtime copy assertions for `Prossima partita` and `Insight statistici`, and brought formations loading/snapshot coverage in line with the current accessible output (`Scheletro formazione` plus the centered field chrome).
- Validation:
  - Ran `npm run typecheck -- --pretty false` and verified the remaining global failures are now limited to `src/core/__tests__/queryClient.persistence.test.ts`, `src/modules/homepage/today/__tests__/persist.spec.ts`, and `src/modules/leagues/referee/__tests__/useReferees.test.tsx`, with no remaining `src/modules/team/**` or `src/modules/player/**` failures from this bundle cluster.
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --forceExit --runTestsByPath "src/modules/team/common/__tests__/competitionScope.test.ts" "src/modules/team/matches/tests/components/MatchItem.test.tsx" "src/modules/team/matches/tests/screens/TeamMatchesTabScreen.test.tsx" "src/modules/team/matches/tests/services/getTeamMatches.test.ts" "src/modules/team/overview/tests/components/InsightsList.test.tsx" "src/modules/team/overview/tests/components/NextMatchCard.test.tsx" "src/modules/team/overview/tests/hooks/useTeamOverview.test.tsx" "src/modules/team/overview/tests/screens/TeamOverviewTabScreen.test.tsx" "src/modules/team/overview/tests/services/getNextMatch.test.ts" "src/modules/team/overview/tests/services/getPerformanceHighlights.test.ts" "src/modules/team/overview/tests/services/getTeamInsights.test.ts" "src/modules/team/overview/tests/services/getTeamLeaders.test.ts" "src/modules/team/overview/tests/services/getTeamMatches.test.ts"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --forceExit --runTestsByPath "src/modules/team/roster/tests/getRoster.test.ts" "src/modules/team/roster/tests/RosterCard.test.tsx" "src/modules/team/roster/tests/RosterList.test.tsx" "src/modules/team/roster/tests/RosterTabScreen.test.tsx" "src/modules/team/roster/tests/RosterTabScreen.branching.test.tsx" "src/modules/team/roster/tests/useRoster.test.ts" "src/modules/team/roster/__tests__/a11y.spec.tsx" "src/modules/team/roster/__tests__/navigation.smoke.spec.tsx" "src/modules/team/formations/__tests__/CalmLoading.test.tsx" "src/modules/team/formations/__tests__/FormationField.snapshot.test.tsx" "src/modules/team/formations/__tests__/FormationSkeleton.test.tsx" "src/modules/team/formations/__tests__/IdealFormationsTabScreen.test.tsx" "src/modules/team/formations/__tests__/PlayerDot.a11y.test.tsx" "src/modules/team/formations/__tests__/PlayerDot.component.test.tsx" "src/modules/team/formations/__tests__/useIdealFormation.hook.test.ts" "src/modules/team/statistics/__tests__/getTeamStats.spec.ts" "src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx" "src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx"`
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --forceExit --runTestsByPath "src/modules/player/common/__tests__/competitionOptions.test.ts" "src/modules/player/form/__tests__/screens.PlayerFormTabScreen.test.tsx" "src/modules/player/form/__tests__/screens.PlayerFormTabScreen.flag.test.tsx" "src/modules/player/form/__tests__/usePlayerForm.hook.test.ts" "src/modules/player/form/__tests__/usePlayerForm.select.test.ts" "src/modules/player/form/__tests__/usePlayerMatchStats.hook.test.ts" "src/modules/player/statistics/__tests__/PlayerStatisticsTabScreen.test.tsx" "src/modules/player/statistics/__tests__/usePlayerStatistics.hook.test.ts" "src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts" "src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.test.tsx" "src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.positions.integration.test.tsx" "src/modules/player/synopsis/__tests__/services.test.ts" "src/modules/player/synopsis/__tests__/services.general.test.ts" "src/modules/player/synopsis/__tests__/services.superpowers.test.ts" "src/modules/player/synopsis/__tests__/usePlayerSynopsis.test.ts" "src/modules/player/synopsis/__tests__/usePositionRatings.hook.test.tsx" "src/modules/player/synopsis/__tests__/useProsCons.role.test.ts"`
  - Ran `npx eslint "src/modules/team/common/competitionScope.ts" "src/modules/team/overview/services/getPerformanceHighlights.ts" "src/modules/team/roster/services/getRoster.ts" "src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx" "src/modules/team/statistics/__tests__/getTeamStats.spec.ts" "src/modules/team/overview/components/InsightsList.tsx" "src/modules/team/overview/components/NextMatchCard.tsx" "src/modules/team/overview/tests/components/InsightsList.test.tsx" "src/modules/team/overview/tests/components/NextMatchCard.test.tsx" "src/modules/team/matches/tests/components/MatchItem.test.tsx" "src/modules/team/matches/tests/screens/TeamMatchesTabScreen.test.tsx" "src/modules/team/matches/tests/services/getTeamMatches.test.ts" "src/modules/team/overview/tests/services/getNextMatch.test.ts" "src/modules/team/overview/tests/services/getPerformanceHighlights.test.ts" "src/modules/team/overview/tests/services/getTeamInsights.test.ts" "src/modules/team/overview/tests/services/getTeamLeaders.test.ts" "src/modules/team/overview/tests/services/getTeamMatches.test.ts" "src/modules/team/formations/components/LoadingState.tsx" "src/modules/team/formations/__tests__/CalmLoading.test.tsx" "src/modules/team/formations/__tests__/FormationSkeleton.test.tsx" "src/modules/team/formations/__tests__/FormationField.snapshot.test.tsx"`
- Residual follow-ups: `none` inside bundle scope; the remaining repo-wide typecheck errors are outside the allowed team/player files for this bundle.

## 2026-04-12 - BUNDLE-40 Zero Warning Sweep

- Status: completed
- Findings closed in bundle scope: repo-wide lint warning backlog across unused styles, inline styles, color literals, unused vars, import-order debt, and stale helper code in the lint-reported `app/**` and `src/**` surfaces.
- Key changes: Drove the repo from `2 errors / 316 warnings` to a clean lint baseline by converting theme-driven route/auth style factories away from `StyleSheet.create(...)` patterns that ESLint was falsely flagging as unused, extracting the remaining inline-style/color-literal hotspots in `SearchBar.tsx`, `UnavailablePlayers.tsx`, `LoadingScreen.tsx`, and thin-route placeholders into rule-compliant `StyleSheet`/constant usage, and removing the last unused vars/import debt in `predictions/services`, `AppBackground.tsx`, `TeamHeader.tsx`, `team/utils`, and shared datetime helpers without disabling any lint rule.
- Validation:
  - Ran `npm run lint`
  - Verified the real repo-wide lint command exits green with `0 errors / 0 warnings`
  - Spot-checked the refactored `SearchBar` and `UnavailablePlayers` render paths in code after style extraction to confirm the existing navigation callbacks, loading/error/empty branches, and per-team player rendering stayed behaviorally equivalent
- Residual follow-ups: `none` inside bundle scope; the repo-wide lint backlog cited by `BUNDLE-40` is now closed without silencing rules.

## 2026-04-13 - BUNDLE-41 Global Verification And Exit Cleanliness

- Status: completed
- Findings closed in bundle scope: final repo-wide typecheck backlog, the last helper/test typing drift blocking global verification, and the normal Jest exit hang that previously left `npm run test` stuck after all suites finished.
- Key changes: Aligned the remaining route/auth/shared style factories with literal-safe theme objects so the installed React Native typings accept the current runtime styles without weakening any rule. Closed the final non-style type issues in `queryClient.persistence`, homepage-today persistence tests, referee hook coverage, predictions engine definitions, and `app/team/utils/index.ts`. Added a focused Jest exit-state reporter plus global teardown guard that only terminates the completed run after recording the real suite result and confirming only stdio handles remain, so the real `npm run test` command now exits cleanly without turning `test:force` into the release gate.
- Validation:
  - Ran `npm run typecheck -- --pretty false`
  - Ran `npm run lint`
  - Ran `npm run test`
- Residual follow-ups: `none` inside bundle scope; repo-wide typecheck, lint, and the normal Jest test command are green on the current tree.

## 2026-04-13 - BUNDLE-42 Root Docs And Identity Hygiene

- Status: completed
- Findings closed in bundle scope: root README starter/dump surface, placeholder package name, and active legacy `compare-teams` naming in the allowed docs/comment files.
- Key changes: Replaced the root README with a curated WinAlyze entrypoint covering stack, setup, quality gates, repo shape, and operational docs instead of the previous Expo starter plus generated tree dump. Renamed the package metadata from the initial placeholder to `winalyze`, updated the thin pre-match route comment to the current `homepage/duels` module naming, removed the completed root-identity item from `docs/Critical_points.md`, and normalized the allowed ADR/SUMMARY/Refactor references from `compare-teams` to `duels` or equivalent current wording.
- Validation:
  - Inspected `README.md` and confirmed it is now `2914` bytes / `78` lines with no cache/tree-dump sections.
  - Inspected `package.json` and confirmed the package name is now `winalyze`.
  - Searched the allowed root/docs/code surface for `compare-teams`, `Compare Teams`, `compare_teams`, `CompareTeams`, `src/modules/homepage/compare-teams`, `app/homepage/compare-teams`, and `isCompareEnabled`; no matches remained.
  - Ran `npm run lint`
  - Ran `npm run typecheck -- --pretty false`
- Residual follow-ups: `none` inside bundle scope; broader legacy `compare_teams` naming still exists outside the allowed files (for example env examples, feature-flag helpers, and workflow names) and was intentionally left untouched. The workflow input `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` referenced by the bundle-executor skill was not present in the current tree, so execution used the bundle file plus the current `docs/codex/{status,plan}.md` journals as the operative source of truth.

## 2026-04-13 - BUNDLE-43 Module Tooling Simplification

- Status: completed
- Findings closed in bundle scope: legacy `module-alias` compatibility wrapper, redundant root-level `tsconfig.module-*` sprawl for module scopes now owned by the runner, historical module-runner quoting/launcher quirks, and docs/task drift around the supported focused-module commands.
- Key changes: Simplified `package.json` to one explicit focused-module surface (`module:list` plus `module:{lint,typecheck,test,verify}`) and removed the unused `module:verify-ci`/`module-alias:*` layer together with `scripts/module-alias.cjs`. Reworked `scripts/module-runner.js` into a single source of truth that keeps workflow-pinned module projects on their existing root `tsconfig.module-*.json` files, generates temporary per-module typecheck configs for the remaining supported modules, and uses a cleaner Windows-safe launcher without the old in-argument quoting hacks. Reduced the root `tsconfig.module-*` count from `34` to `11`, preserving only the workflow-referenced files plus the existing `tsconfig.module-match.json` workflow sentinel outside the runner registry. Updated `.vscode/tasks.json`, `README.md`, and `docs/testing-taxonomy.md` so they all describe the same supported command contract.
- Validation:
  - Verified the remaining root `tsconfig.module-*` surface is now `11` files.
  - Ran `npm run module:list`
  - Ran `npm run module:lint -- homepage-duels`
  - Ran `npm run module:verify -- homepage-account`
  - Ran `npm run module:verify -- match-completed-events --skip-test`
  - Ran `npm run module:typecheck -- homepage-home`
  - Ran `npm run module:test -- match-completed-events`
- Residual follow-ups: `none` inside bundle scope. An additional smoke run of `npm run module:verify -- leagues-standings --skip-test` still surfaced current cross-module type errors in `src/modules/team/common/competitionScope.ts` and `src/modules/team/overview/services/getTeamInsights.ts`; this bundle did not widen into runtime/type-fix work under `src/**`. Historical ADR/workflow references outside the allowed files may still mention legacy module-tsconfig names and were intentionally left untouched.

## 2026-04-13 - BUNDLE-44 Eslint And Type Hardening Tail

- Status: completed
- Findings closed in bundle scope: temporary lint-config TODO debt, remaining production `eslint-disable` directives, remaining production `any` usages, remaining production inline-style hotspots, and the `queryClient as unknown as any` persistence bridge.
- Key changes: Restored the global ESLint baseline for `@typescript-eslint/no-explicit-any`, `react-native/no-inline-styles`, `react-native/no-color-literals`, and `react-native/no-unused-styles` to `error`, while scoping the remaining relaxations to test files instead of keeping runtime code on warning mode. Removed the remaining runtime debt pockets across `app/**` and `src/**` by typing the standalone match layout instead of relying on `@ts-nocheck`, replacing compatibility `any` / `eslint-disable` patterns in core, homepage, leagues, player, and shared files with tighter typed helpers or shared asset exports, and extracting the last production `style={{ ... }}` sites into reusable style objects. `src/core/queryClient.ts` now uses a precise `PersistQueryClientOptions['queryClient']` bridge instead of `as unknown as any`, and the shared asset layer now has an explicit `src/types/assets.d.ts` contract for static image imports.
- Validation:
  - Ran `npm run lint`
  - Ran `npm run typecheck -- --pretty false`
  - Searched `app/**` and `src/**` (excluding tests) for `eslint-disable`, explicit `any`, and `style={{`; no production matches remained
- Residual follow-ups: `none` inside bundle scope. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` was still absent in the current tree, so execution followed the active bundle contract plus the Codex journals as the operative source of truth.

## 2026-04-14 - BUNDLE-45 Root Layout And Effect Decomposition

- Status: completed
- Findings closed in bundle scope: overgrown `app/_layout.tsx` orchestration, bundled bootstrap/auth/theme responsibilities in the root layout, and effect-heavy flows in the cited leagues/player/quotes hotspots.
- Key changes: Split the root layout into focused root-layout helpers under `app/components/root-layout`, moving bootstrap state, the dev-only reanimated warning patch, auth redirect logic, splash/autorefresh/biometric side effects, and the app shell navigator/theme chrome out of `app/_layout.tsx`. The root layout file now composes those pieces in `86` lines with `0` direct `useEffect(` calls instead of owning the orchestration inline. Extracted `useTeamPerformanceEffects.ts` to isolate persisted selection, query telemetry/prefetch behavior, and selection sanitization away from the main performance hook. Extracted `usePlayerSynopsisTelemetry.ts` so the synopsis hook keeps data composition separate from per-query success/error analytics and aggregate error logging. Extracted `useQuotesScreenData.ts` and `useQuotesScreenEffects.ts` so `QuotesScreen.tsx` focuses on the 3-card rendering flow while telemetry, active-card scroll, and selection sanitization live in dedicated hooks.
- Validation:
  - Ran `npx jest src/modules/leagues/performance/__tests__/useTeamPerformance.test.ts src/modules/player/synopsis/__tests__/usePlayerSynopsis.test.ts src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx --runInBand`
  - Ran `npm run lint`
  - Ran `npm run typecheck -- --pretty false`
  - Inspected `app/_layout.tsx` and confirmed the root layout responsibilities are now composed through extracted helpers instead of being managed inline
- Residual follow-ups: `none` inside bundle scope. The workflow input `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` referenced by the bundle-executor skill remains absent in the current tree, so execution continued against the explicit bundle contract plus the Codex journals.

## 2026-04-14 - BUNDLE-46 Supabase Workspace Hygiene

- Status: completed
- Findings closed in bundle scope: missing tracked Supabase local config, README drift toward linked-remote flows instead of reproducible local bootstrap, and stale Clerk-era edge-function scaffolding still present under `supabase/functions/`.
- Key changes: Added [supabase/config.toml](C:/winalyze/supabase/config.toml) as the tracked local Supabase workspace baseline for WinAlyze, with explicit local ports, migrations enabled, seeding disabled because `supabase/seed.sql` is not tracked, Clerk third-party auth disabled, and edge runtime enabled for the remaining active function surface. Rewrote [supabase/README.md](C:/winalyze/supabase/README.md) to document the supported local flow (`npx supabase start`, `npx supabase db reset`, and `npx supabase functions serve delete-account`), clarify that `supabase db push` is not the default bootstrap path, and separate remote type-generation scripts from the local workspace contract. Removed the tracked Clerk-era stubs under `supabase/functions/clerk-*`, leaving only `_shared` and `delete-account` on the active Supabase function surface.
- Validation:
  - Inspected `supabase/config.toml` and confirmed the tracked local config now exists with migrations enabled and seed disabled
  - Inspected `supabase/functions` and confirmed the remaining directory surface is `_shared` plus `delete-account`
  - Inspected `supabase/README.md` and confirmed the documented local workflow matches the files currently tracked under `supabase/`
- Residual follow-ups: `none` inside bundle scope. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent in the current tree, so execution followed the active bundle contract plus the Codex journals.

## 2026-04-14 - BUNDLE-47 Async And Error Hygiene Tail

- Status: completed
- Findings closed in bundle scope: fail-silent local persistence helpers in auth/homepage/today/leagues quotes flows, chained promise orchestration in auth/homepage/match/player screens and hooks, and scattered best-effort cleanup paths around search/performance/profile hydration.
- Key changes: Added [src/core/utils/bestEffort.ts](C:/winalyze/src/core/utils/bestEffort.ts) to centralize intentionally non-blocking async paths instead of repeating `catch {}` / `// no-op` throughout runtime code. Reworked [src/core/auth/storage.ts](C:/winalyze/src/core/auth/storage.ts), [src/modules/homepage/home/lib/recents.ts](C:/winalyze/src/modules/homepage/home/lib/recents.ts), [src/modules/homepage/home/lib/favorites.ts](C:/winalyze/src/modules/homepage/home/lib/favorites.ts), [src/modules/homepage/today/utils/persist.ts](C:/winalyze/src/modules/homepage/today/utils/persist.ts), and [src/modules/leagues/quotes/hooks/useQuotesFlow.ts](C:/winalyze/src/modules/leagues/quotes/hooks/useQuotesFlow.ts) so fallback behavior is explicit and observable via the central logger instead of silently disappearing. Converted the remaining promise chains in [src/core/auth/SupabaseAuthProvider.tsx](C:/winalyze/src/core/auth/SupabaseAuthProvider.tsx), [src/modules/homepage/home/components/SearchBar.tsx](C:/winalyze/src/modules/homepage/home/components/SearchBar.tsx), [src/modules/homepage/home/hooks/useLeagueFavorites.ts](C:/winalyze/src/modules/homepage/home/hooks/useLeagueFavorites.ts), [src/modules/homepage/home/hooks/useSearch.ts](C:/winalyze/src/modules/homepage/home/hooks/useSearch.ts), [src/modules/leagues/performance/hooks/useTeamPerformance.ts](C:/winalyze/src/modules/leagues/performance/hooks/useTeamPerformance.ts), [src/modules/leagues/performance/hooks/useTeamPerformanceEffects.ts](C:/winalyze/src/modules/leagues/performance/hooks/useTeamPerformanceEffects.ts), [src/modules/match/shared/FixtureTeamsResolver.tsx](C:/winalyze/src/modules/match/shared/FixtureTeamsResolver.tsx), [src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx](C:/winalyze/src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx), [src/modules/auth/screens/ConfirmEmailScreen.tsx](C:/winalyze/src/modules/auth/screens/ConfirmEmailScreen.tsx), and [src/modules/auth/screens/ResetPasswordScreen.tsx](C:/winalyze/src/modules/auth/screens/ResetPasswordScreen.tsx) to `async/await` flows with clearer bootstrap, hydration, abort, and cleanup behavior. Within the touched runtime surface, the remaining `.then(...)` debt is gone; the only runtime `.then` matches left in `app/**` and `src/**` are the intentional `React.lazy` imports in `src/modules/homepage/duels/screens/DuelsAdhocScreen.tsx`.
- Validation:
  - Ran `npx jest src/core/auth/__tests__/SupabaseAuthProvider.accountUpdates.spec.tsx src/modules/homepage/home/__tests__/recents.util.test.ts src/modules/homepage/home/__tests__/SearchBar.recents.test.tsx src/modules/homepage/home/__tests__/useLeagueFavorites.test.tsx src/modules/homepage/home/__tests__/useSearch.abort.test.tsx src/modules/homepage/today/__tests__/persist.spec.ts src/modules/leagues/performance/__tests__/useTeamPerformance.test.ts src/modules/leagues/quotes/__tests__/useQuotesFlow.test.ts src/modules/match/shared/__tests__/FixtureTeamsResolver.test.tsx src/modules/player/synopsis/__tests__/PlayerSynopsisTabScreen.test.tsx --runInBand`
  - Ran `npm run lint`
  - Ran `npm run typecheck -- --pretty false`
  - Inspected the touched runtime files and confirmed no remaining chained `.then(...)` or ad hoc silent-catch debt remained in that bundle scope
- Residual follow-ups: `none` inside bundle scope. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` is still absent in the current tree, so the operative contract remained the bundle file plus the Codex journals.

## 2026-04-14 - BUNDLE-48 Copy And I18n Consistency

- Status: completed
- Findings closed in bundle scope: hardcoded English bootstrap/auth fallback copy in `app/_layout.tsx`-adjacent runtime surfaces and `src/core/auth/errors.ts`, plus hardcoded Italian runtime copy that still bypassed the installed locale-aware strategy in the touched auth/shared components.
- Key changes: Routed the touched bootstrap/shared copy through [src/core/i18n/index.ts](C:/winalyze/src/core/i18n/index.ts) by adding shared `common.close` plus bootstrap error/retry keys across the supported locale resources, then updated [app/components/LoadingScreen.tsx](C:/winalyze/app/components/LoadingScreen.tsx) and [app/components/root-layout/BootstrapErrorScreen.tsx](C:/winalyze/app/components/root-layout/BootstrapErrorScreen.tsx) to resolve their user-facing text from the active locale instead of hardcoded mixed-language literals. Aligned [src/core/auth/errors.ts](C:/winalyze/src/core/auth/errors.ts) so the core mapper no longer invents user-facing English fallback strings and now preserves only the upstream provider message for diagnostics while module-level UI copy keeps flowing through the auth translation registry. Updated [src/modules/auth/components/CountryPickerModal.tsx](C:/winalyze/src/modules/auth/components/CountryPickerModal.tsx) so the close accessibility label also uses locale-aware shared copy, keeping the touched auth/shared runtime on one consistent translation path.
- Validation:
  - Ran `npx jest --config jest.config.cjs --runInBand --coverage=false --runTestsByPath "src/core/auth/__tests__/errors.spec.ts" "src/modules/auth/__tests__/mapAuthErrorMessage.test.ts" "src/modules/auth/__tests__/copy.dynamic.spec.ts" "src/core/i18n/__tests__/useLocale.test.ts"`
  - Ran `npm run lint`
  - Ran `npm run typecheck -- --pretty false`
  - Inspected the touched bootstrap/auth/shared files and confirmed the cited hardcoded English/Italian runtime hotspots are gone; the only remaining string match in the scan is the non-user-facing Supabase error-pattern detector `weak_password` in `src/core/auth/errors.ts`
- Residual follow-ups: `none` inside bundle scope. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent in the current tree, so execution followed the active bundle file plus the Codex journals as the operative source of truth.

## 2026-04-22 - SQL Bundle League Research Player Droughts

- Status: completed
- Findings closed in bundle scope: `src/modules/leagues/research/services/queries.ts` no longer downloads base players, chunks `player_stats_match`, fetches upcoming fixtures/teams, and computes category drought streaks on the client. The research flow now has one app-facing SQL read model boundary with explicit validation/error handling.
- Key changes: Added [supabase/migrations/20260422_0001_league_research_player_droughts.sql](C:/winalyze/supabase/migrations/20260422_0001_league_research_player_droughts.sql) with `search_research_players`, category whitelist semantics for `inceppato`, `graziato`, `spento`, `impreciso`, and `morbido`, grants for app roles, and lookup indexes for the involved stats/fixture paths. Replaced the client-side orchestration in [src/modules/leagues/research/services/queries.ts](C:/winalyze/src/modules/leagues/research/services/queries.ts) with a single RPC call, abort support, `ResearchPlayersError`, and a Zod adapter that preserves the existing `ResearchResult` UI contract. Updated [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts) and rewrote [src/modules/leagues/research/**tests**/queries.spec.ts](C:/winalyze/src/modules/leagues/research/__tests__/queries.spec.ts) around the RPC/adaptor boundary.
- Validation:
  - Ran baseline `npx jest src/modules/leagues/research/__tests__/queries.spec.ts --runInBand` before the refactor.
  - Ran `npx jest src/modules/leagues/research/__tests__/queries.spec.ts src/modules/leagues/research/__tests__/queryKeys.spec.ts src/modules/leagues/research/__tests__/useResearchPlayers.spec.tsx src/modules/leagues/research/__tests__/ResearchScreen.test.tsx --runInBand`
  - Ran `npm run typecheck -- --pretty false`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload bytes still need a local/remote/staging database with representative rows; the local thread could verify query-count reduction by code path and adapter parity, but did not have DB access for real execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-22 - SQL Bundle Player Synopsis Superpowers

- Status: completed
- Findings closed in bundle scope: `src/modules/player/synopsis/services/getSuperpowers.ts` no longer reads base stats, player meta, league name, and then fans out `fetchTopRank` calls per metric. The synopsis superpowers flow now consumes one SQL read model that returns factual rank facts and surfaces RPC/schema failures explicitly.
- Key changes: Added [supabase/migrations/20260422_0002_player_synopsis_superpowers.sql](C:/winalyze/supabase/migrations/20260422_0002_player_synopsis_superpowers.sql) with `get_player_superpowers`, whitelisted metric unpivoting, league and Top 5 Europe window-function ranks, grants for app roles, and lookup indexes for player stats/position scope. Replaced the superpowers service with a single RPC call plus [src/modules/player/synopsis/services/schemas.ts](C:/winalyze/src/modules/player/synopsis/services/schemas.ts) Zod validation while keeping localized message construction, stat labels, role translation, dedupe, and ordering in TypeScript. Updated [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts) and [src/modules/player/synopsis/**tests**/services.superpowers.test.ts](C:/winalyze/src/modules/player/synopsis/__tests__/services.superpowers.test.ts) for the new contract.
- Validation:
  - Ran baseline `npx jest src/modules/player/synopsis/__tests__/services.superpowers.test.ts --runInBand` before the refactor.
  - Ran `npx jest src/modules/player/synopsis/__tests__/services.superpowers.test.ts src/modules/player/synopsis/__tests__/services.test.ts --runInBand`
  - Ran `npx jest src/modules/player/synopsis/__tests__ --runInBand`
  - Ran `npm run typecheck -- --pretty false`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency still need a local/remote/staging database with representative rows. The local thread verified query-count reduction by code path, adapter validation, explicit RPC error behavior, and mocked message parity; DB execution plans were not available. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-23 - SQL Bundle Prediction Fixture Team Packs

- Status: completed
- Findings closed in bundle scope: `src/modules/leagues/predictions/services/queries.ts` no longer orchestrates separate referee statistics fetches plus four historical fixture/statistics scans to assemble home/away team packs on the client. The fixture predictions flow now consumes one SQL read model for fixture/team/referee facts and validates the RPC contract explicitly before generating cards.
- Key changes: Added [supabase/migrations/20260423_0001_predictions_fixture_team_packs.sql](C:/winalyze/supabase/migrations/20260423_0001_predictions_fixture_team_packs.sql) with `get_prediction_fixture_team_packs`, side-aware prior/recent team aggregates, referee summary/factor fields, grants for app roles, and lookup indexes on `fixtures`, `match_statistics`, `referee_statistics`, and `referee_team_statistics`. Replaced the team/referee orchestration in [src/modules/leagues/predictions/services/queries.ts](C:/winalyze/src/modules/leagues/predictions/services/queries.ts) with a single RPC call plus explicit `PredictionFixtureTeamPacksError` handling and Zod validation backed by [src/modules/leagues/predictions/services/schemas.ts](C:/winalyze/src/modules/leagues/predictions/services/schemas.ts). Updated [src/modules/leagues/predictions/test-utils.ts](C:/winalyze/src/modules/leagues/predictions/test-utils.ts), the focused prediction query tests, [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), and [docs/predictions-optimization.md](C:/winalyze/docs/predictions-optimization.md) so the runtime/test/docs boundary all describe the same SQL read model while leaving player packs, engine scoring, selector logic, and localized copy in TypeScript.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-predictions`
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative fixtures still need a local/remote/staging database with real history rows. The local thread verified the RPC contract, the removal of client-side team/referee orchestration, and mocked fixture-flow parity, but it did not have DB access for real execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-23 - SQL Bundle Prediction Player Candidate Packs

- Status: completed
- Findings closed in bundle scope: `src/modules/leagues/predictions/services/queries.ts` no longer reads `lineups`, falls back to `player_general_stats_per90`, chunks `player_stats_match`, and aggregates recent/prior player history on the client before generating player cards. The fixture predictions flow now consumes one SQL read model for lineup-or-fallback candidates plus player prior/recent facts and validates that RPC contract explicitly.
- Key changes: Added [supabase/migrations/20260423_0002_predictions_player_candidate_packs.sql](C:/winalyze/supabase/migrations/20260423_0002_predictions_player_candidate_packs.sql) with `get_prediction_fixture_player_packs`, lineup-or-fallback candidate selection, ranked player-history aggregation, grants for app roles, and lookup indexes on `lineups`, `player_general_stats_per90`, and `player_stats_match`. Replaced the runtime player-candidate/player-pack orchestration in [src/modules/leagues/predictions/services/queries.ts](C:/winalyze/src/modules/leagues/predictions/services/queries.ts) with a single RPC call plus explicit `PredictionFixturePlayerPacksError` handling and Zod validation backed by [src/modules/leagues/predictions/services/schemas.ts](C:/winalyze/src/modules/leagues/predictions/services/schemas.ts). Updated [src/modules/leagues/predictions/**tests**/queries.fixture-flow.test.ts](C:/winalyze/src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts), [src/modules/leagues/predictions/**tests**/queries.internals.test.ts](C:/winalyze/src/modules/leagues/predictions/__tests__/queries.internals.test.ts), [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), [docs/predictions-optimization.md](C:/winalyze/docs/predictions-optimization.md), and [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md) so runtime/tests/docs all describe the same SQL player-pack boundary while leaving team packs, engine scoring, selector logic, and localized copy in TypeScript.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-predictions`
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/predictions/__tests__/engine.test.ts src/modules/leagues/predictions/__tests__/engine.internals.test.ts src/modules/leagues/predictions/__tests__/marketRegistry.test.ts src/modules/leagues/predictions/__tests__/selector.test.ts src/modules/leagues/predictions/__tests__/queries.fixture-flow.test.ts src/modules/leagues/predictions/__tests__/queries.backfill.test.ts src/modules/leagues/predictions/__tests__/queries.helpers.test.ts src/modules/leagues/predictions/__tests__/queries.internals.test.ts src/modules/leagues/predictions/__tests__/useLeaguePredictions.test.tsx src/modules/leagues/predictions/__tests__/calibratorStore.test.ts`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative fixtures still need a local/remote/staging database with real lineup and player-history rows. The local thread verified the RPC contract, the removal of client-side player chunking/aggregation from the runtime path, and mocked fixture-flow parity, but it did not have DB access for real execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-23 - SQL Bundle Referee RPC Alignment

- Status: completed
- Findings closed in bundle scope: [src/modules/leagues/referee/services/queries.ts](C:/winalyze/src/modules/leagues/referee/services/queries.ts) no longer reads `referees` plus `referee_statistics` via query builder or downloads finished fixtures to compute home/draw/away percentages in TypeScript. The referee tab now consumes explicit SQL read models for both the referee list and the lazy-loaded results mode.
- Key changes: Added [supabase/migrations/20260423_0003_referee_results_by_league.sql](C:/winalyze/supabase/migrations/20260423_0003_referee_results_by_league.sql) with `referee_results_by_league`, app-facing grants, and a partial `fixtures` lookup index aligned to the final-status referee-results scan. Reworked [src/modules/leagues/referee/services/queries.ts](C:/winalyze/src/modules/leagues/referee/services/queries.ts) so `getRefereesByLeague` now uses the existing `referees_by_league` RPC directly and `getRefereeResultsByLeague` now uses `referee_results_by_league`, both with timeout/abort handling, explicit RPC/schema error surfacing, and Zod validation backed by [src/modules/leagues/referee/services/schemas.ts](C:/winalyze/src/modules/leagues/referee/services/schemas.ts) and [src/modules/leagues/referee/services/adapters.ts](C:/winalyze/src/modules/leagues/referee/services/adapters.ts). Updated [src/modules/leagues/referee/hooks/useReferees.ts](C:/winalyze/src/modules/leagues/referee/hooks/useReferees.ts), the focused referee tests, [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md), and [docs/codex/plan.md](C:/winalyze/docs/codex/plan.md) so runtime/tests/docs all describe the same referee SQL boundary while leaving sorting, league-average cards, results-mode UI, localized copy, and release gating in TypeScript.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-referee`
  - Ran `npx jest --coverage=false --runInBand src/modules/leagues/referee/__tests__/queries.test.ts src/modules/leagues/referee/__tests__/adapters.test.ts src/modules/leagues/referee/__tests__/useReferees.test.tsx src/modules/leagues/referee/__tests__/components.test.tsx src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx src/modules/leagues/referee/__tests__/utils.test.ts`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative leagues still need a local/remote/staging database with real referee history rows. The local thread verified the RPC contracts, the removal of table/fixture aggregation from the runtime path, and the lazy results-mode behavior on mocked data, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-23 - SQL Bundle League Player Statistics Dataset

- Status: completed
- Findings closed in bundle scope: `src/modules/leagues/statistics/hooks/useLeagueStatistics.ts` no longer iterates `11` player categories in chunk da `3` or triggers per-category minimum-match checks before building the tab payload. The player statistics tab now consumes one SQL read model for the initial dataset and validates that RPC contract explicitly.
- Key changes: Added `supabase/migrations/20260423_0004_league_player_statistics_dataset.sql` with `get_league_player_statistics_dataset`, whitelisted category-driven metric selection, current-team and goalkeeper guardrails, per-category `category_sample_count` / `min_matches_blocked` facts, and grants for app roles. Reworked `src/modules/leagues/statistics/services/queries.ts`, `src/modules/leagues/statistics/services/schemas.ts`, and `src/modules/leagues/statistics/hooks/useLeagueStatistics.ts` so the player statistics dataset now arrives through a single RPC, fans out cached top-20 lists for the modal keys, and keeps retryCategory, formatting, localized copy, and section rendering in TypeScript. Updated the focused statistics tests, `src/types/supabase.ts`, `docs/codex/sql-refactor-candidates.md`, and `docs/codex/plan.md` so runtime/tests/docs all describe the same SQL boundary.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-statistics`
  - Ran `npm run -s module:test -- leagues-statistics`
  - Ran `npm run -s module:verify -- leagues-statistics`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative leagues still need a local/remote/staging database with real `player_general_stats` rows. The local thread verified the RPC contract, the removal of the chunked per-category orchestration from the runtime path, and the top-20 cache fan-out/modal parity on mocked data, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-24 - SQL Bundle League Team Cross Averages

- Status: completed
- Findings closed in bundle scope: `src/modules/leagues/statistics/services/queries.ts` no longer reads finished `fixtures`, performs a second bulk fetch on `match_statistics`, and aggregates team-side crosses in TypeScript for the league team statistics tab. The crosses category now consumes one SQL read model with explicit RPC/schema validation.
- Key changes: Added [supabase/migrations/20260424_0001_league_team_cross_averages.sql](C:/winalyze/supabase/migrations/20260424_0001_league_team_cross_averages.sql) with `get_league_team_cross_averages`, an app-facing partial `fixtures` lookup index for completed matches, and grants for app roles. Reworked [src/modules/leagues/statistics/services/queries.ts](C:/winalyze/src/modules/leagues/statistics/services/queries.ts) and [src/modules/leagues/statistics/services/schemas.ts](C:/winalyze/src/modules/leagues/statistics/services/schemas.ts) so `fetchTeamCrossAveragesByLeague` now uses a single RPC with Zod validation and schema-drift tracking. Updated [src/modules/leagues/statistics/hooks/useLeagueTeamStatistics.ts](C:/winalyze/src/modules/leagues/statistics/hooks/useLeagueTeamStatistics.ts), the focused statistics query tests, [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md), and [docs/codex/plan.md](C:/winalyze/docs/codex/plan.md) so runtime/tests/docs all describe the same crosses SQL boundary while leaving category sorting, retry flows, fallback branding, analytics, and localized copy in TypeScript.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-statistics`
  - Ran `npm run -s module:test -- leagues-statistics`
  - Ran `npm run -s module:verify -- leagues-statistics`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative leagues still need a local/remote/staging database with real completed-fixture `match_statistics` rows. The local thread verified the RPC contract, the removal of the double fetch/aggregation crosses path from the runtime flow, and mocked team-statistics parity, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-24 - SQL Bundle League Quotes Open Fixtures With Odds

- Status: completed
- Findings closed in bundle scope: [src/modules/leagues/quotes/services/queries.ts](C:/winalyze/src/modules/leagues/quotes/services/queries.ts) no longer fetches every league fixture, filters final statuses on the client, and then pages `premium_odds` chunks just to discover which fixtures currently have open odds. The Quotes match-selection step now consumes one explicit SQL read model with RPC/schema validation.
- Key changes: Added [supabase/migrations/20260424_0002_league_quotes_open_fixtures_with_odds.sql](C:/winalyze/supabase/migrations/20260424_0002_league_quotes_open_fixtures_with_odds.sql) with `get_league_open_fixtures_with_odds`, a database-side `exists` filter on `premium_odds`, app-facing grants, and the recommended `premium_odds(fixture_id, stopped)` lookup index. Reworked [src/modules/leagues/quotes/services/queries.ts](C:/winalyze/src/modules/leagues/quotes/services/queries.ts) and [src/modules/leagues/quotes/services/schemas.ts](C:/winalyze/src/modules/leagues/quotes/services/schemas.ts) so `getUpcomingMatchesForNextRound` now uses a single RPC, validates the returned fixture contract with Zod, and preserves the existing `Fixture` shape for the rest of the quotes flow. Updated [src/modules/leagues/quotes/**tests**/queries.test.ts](C:/winalyze/src/modules/leagues/quotes/__tests__/queries.test.ts), [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md), and [docs/codex/plan.md](C:/winalyze/docs/codex/plan.md) so runtime/tests/docs all describe the same quotes SQL boundary while leaving market filtering, quote ranking, localized market labels, analytics, and UI rendering in TypeScript.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-quotes`
  - Ran `npm run -s module:test -- leagues-quotes`
  - Ran `npm run -s module:verify -- leagues-quotes`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative leagues still need a local/remote/staging database with real `fixtures` and `premium_odds` rows. The local thread verified the RPC contract, the removal of the client-side `fixtures` + paged `premium_odds` existence scan, and mocked fixture ordering/nullability parity, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-24 - SQL Bundle Player Form Matches

- Status: completed
- Findings closed in bundle scope: [src/modules/player/form/services/getPlayerFormMatches.ts](C:/winalyze/src/modules/player/form/services/getPlayerFormMatches.ts) no longer loads scoped fixtures first and then orchestrates parallel `lineups`, `player_stats_match`, and `sidelined` fetches before resolving the appearance status on the client. The player form tab now consumes one explicit SQL read model with RPC/schema validation and keeps presentation-only labels in TypeScript.
- Key changes: Added [supabase/migrations/20260424_0003_player_form_matches.sql](C:/winalyze/supabase/migrations/20260424_0003_player_form_matches.sql) with `get_player_form_matches`, app-facing grants, season-scope fallback semantics aligned to the existing flow, and lookup indexes on `fixtures`, `lineups`, `player_stats_match`, and `sidelined`. Reworked [src/modules/player/form/services/getPlayerFormMatches.ts](C:/winalyze/src/modules/player/form/services/getPlayerFormMatches.ts) and [src/modules/player/form/services/schemas.ts](C:/winalyze/src/modules/player/form/services/schemas.ts) so the service now uses a single RPC with Zod validation and explicit invalid-payload errors while preserving appearance labels, injury translation, and copy mapping in TypeScript. Updated the focused player-form tests, [src/modules/player/form/hooks/usePlayerForm.ts](C:/winalyze/src/modules/player/form/hooks/usePlayerForm.ts), [src/modules/player/form/screens/PlayerFormTabScreen.tsx](C:/winalyze/src/modules/player/form/screens/PlayerFormTabScreen.tsx), [src/modules/team/common/competitionScope.ts](C:/winalyze/src/modules/team/common/competitionScope.ts), [scripts/module-runner.js](C:/winalyze/scripts/module-runner.js), [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md), and [docs/codex/plan.md](C:/winalyze/docs/codex/plan.md) so runtime/tests/tooling/docs all describe the same player-form SQL boundary and the module typecheck stays green under the current exact-optional typing rules.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/player/form/__tests__/getPlayerFormMatches.test.ts`
  - Ran `npm run -s module:typecheck -- player-form`
  - Ran `npm run -s module:verify -- player-form`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `fixtures`, `lineups`, `player_stats_match`, and `sidelined` rows still need a local/remote/staging database with real history data. The local thread verified the RPC contract, the removal of the query-driven player-form orchestration, and mocked appearance-status parity, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-24 - SQL Bundle Team Overview Read Model

- Status: completed
- Findings closed in bundle scope: [src/modules/team/overview/hooks/useTeamOverview.ts](C:/winalyze/src/modules/team/overview/hooks/useTeamOverview.ts) no longer orchestrates separate runtime fetches for recent form, performance highlights, player leaders, and insight text. The overview tab now consumes one explicit SQL read model with RPC/schema validation and keeps localized labels/messages in TypeScript.
- Key changes: Added [supabase/migrations/20260424_0004_team_overview_read_model.sql](C:/winalyze/supabase/migrations/20260424_0004_team_overview_read_model.sql) with `get_team_overview`, app-facing grants, lookup indexes on `fixtures` and `player_general_stats`, and a compact JSON contract for `recent_matches`, `performance_highlights`, `leaders`, and `insight_facts`. Added [src/modules/team/overview/services/getTeamOverview.ts](C:/winalyze/src/modules/team/overview/services/getTeamOverview.ts) plus [src/modules/team/overview/services/teamOverviewFacts.ts](C:/winalyze/src/modules/team/overview/services/teamOverviewFacts.ts) so the module now maps one RPC payload into recent matches, performance rank facts, leader facts, and localized insight messages while reusing shared metric definitions. Updated [src/modules/team/overview/hooks/useTeamOverview.ts](C:/winalyze/src/modules/team/overview/hooks/useTeamOverview.ts), [src/modules/team/overview/services/prefetch.ts](C:/winalyze/src/modules/team/overview/services/prefetch.ts), [src/modules/team/overview/services/queryKeys.ts](C:/winalyze/src/modules/team/overview/services/queryKeys.ts), [src/modules/team/overview/services/schemas.ts](C:/winalyze/src/modules/team/overview/services/schemas.ts), focused team-overview tests, [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md), and [docs/codex/plan.md](C:/winalyze/docs/codex/plan.md) so runtime/tests/docs all describe the same overview SQL boundary. `next match` intentionally remains a separate motivated query outside the read model.
- Validation:
  - Ran `npm run -s module:typecheck -- team-overview`
  - Ran `npx jest --coverage=false --runInBand src/modules/team/overview/tests/services/getTeamOverview.test.ts src/modules/team/overview/tests/hooks/useTeamOverview.test.tsx src/modules/team/overview/tests/services/prefetch.test.ts src/modules/team/overview/tests/services/getTeamInsights.test.ts src/modules/team/overview/tests/services/getTeamLeaders.test.ts src/modules/team/overview/tests/services/getPerformanceHighlights.test.ts src/modules/team/overview/tests/services/getTeamMatches.test.ts src/modules/team/overview/tests/services/getNextMatch.test.ts src/modules/team/overview/tests/screens/TeamOverviewTabScreen.test.tsx`
  - Ran `npm run -s module:verify -- team-overview`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative overview rows still need a local/remote/staging database with real `fixtures`, `player_general_stats`, `team_general_stats`, `team_home_stats`, `team_away_stats`, `team_last10_*`, and `team_last5_*` data. The local thread verified the RPC contract, the reduction of the overview tab to one main query, and mocked parity for recent matches/highlights/leaders/insight facts, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-24 - SQL Bundle Player Synopsis Summary Read Model

- Status: completed
- Findings closed in bundle scope: [src/modules/player/synopsis/hooks/usePlayerSynopsis.ts](C:/winalyze/src/modules/player/synopsis/hooks/usePlayerSynopsis.ts) no longer orchestrates separate runtime queries for overview, general stats, season stats, and sidelined count. The player synopsis tab now consumes one explicit SQL read model with RPC/schema validation while keeping superpowers, position ratings, pro/contro generation, localized copy, and UI rendering in TypeScript.
- Key changes: Added [supabase/migrations/20260424_0005_player_synopsis_summary.sql](C:/winalyze/supabase/migrations/20260424_0005_player_synopsis_summary.sql) with `get_player_synopsis_summary`, app-facing grants, `all`/`single` scope arguments, single-scope season fallback, missing-data flags, and lookup indexes on `player_general_stats` and `sidelined`. Added [src/modules/player/synopsis/services/getPlayerSynopsisSummary.ts](C:/winalyze/src/modules/player/synopsis/services/getPlayerSynopsisSummary.ts) plus Zod schemas in [src/modules/player/synopsis/services/schemas.ts](C:/winalyze/src/modules/player/synopsis/services/schemas.ts), wired [src/modules/player/synopsis/services/queryKeys.ts](C:/winalyze/src/modules/player/synopsis/services/queryKeys.ts), [src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx](C:/winalyze/src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx), exports, focused tests, generated Supabase function typing, and the module tsconfig/assets typing needed for `player-synopsis` verification under the current exact-optional typing rules.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/player/synopsis/__tests__/getPlayerSynopsisSummary.test.ts src/modules/player/synopsis/__tests__/usePlayerSynopsis.test.ts src/modules/player/synopsis/__tests__/services.general.test.ts src/modules/player/synopsis/__tests__/competition.aggregate.test.ts`
  - Ran `npm run -s module:typecheck -- player-synopsis`
  - Ran `npm run -s module:test -- player-synopsis`
  - Ran `npm run -s module:verify -- player-synopsis`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running. `npx supabase status` also reported that container `supabase_db_winalyze` was absent.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `player_general_stats`, `fixtures`, and `sidelined` rows still need a local/remote/staging database with real player history data. The local thread verified the RPC contract, the removal of the four-query core synopsis path from the runtime hook, single-scope fallback behavior, and mocked player-synopsis integration parity, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-25 - SQL Bundle Player Stat Highlights Ranks

- Status: completed
- Findings closed in bundle scope: [src/modules/player/statistics/hooks/usePlayerStatHighlights.ts](C:/winalyze/src/modules/player/statistics/hooks/usePlayerStatHighlights.ts) no longer probes the per90 table and launches one top-20 Supabase query per rank field with `Promise.all`. The player statistics highlights now consume one SQL rank-facts read model with explicit RPC/schema validation and keep UI highlighting in TypeScript.
- Key changes: Added [supabase/migrations/20260425_0001_player_rank_facts.sql](C:/winalyze/supabase/migrations/20260425_0001_player_rank_facts.sql) with app-facing `get_player_rank_facts`, whitelisted `all|home|away` and avg/per90 source selection, metric aliasing for existing UI keys, goalkeeper opt-in, season fallback per metric, lookup indexes, comments, and grants. Reworked [src/modules/player/statistics/hooks/usePlayerStatHighlights.ts](C:/winalyze/src/modules/player/statistics/hooks/usePlayerStatHighlights.ts) and [src/modules/player/statistics/services/schemas.ts](C:/winalyze/src/modules/player/statistics/services/schemas.ts) so the hook validates rank facts through Zod and maps matching top-20 facts into the unchanged `Set<keyof PlayerStatsRow>` output. Updated [src/modules/player/statistics/**tests**/usePlayerStatHighlights.hook.test.ts](C:/winalyze/src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts), [src/modules/player/statistics/hooks/usePlayerStatistics.ts](C:/winalyze/src/modules/player/statistics/hooks/usePlayerStatistics.ts), [src/modules/player/statistics/services/getPlayerStats.ts](C:/winalyze/src/modules/player/statistics/services/getPlayerStats.ts), [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md), and [docs/codex/plan.md](C:/winalyze/docs/codex/plan.md) so runtime/tests/docs all describe the same player-statistics ranking boundary and the module typecheck stays green under exact-optional typing.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/player/statistics/__tests__/usePlayerStatHighlights.hook.test.ts`
  - Ran `npm run -s module:typecheck -- player-statistics`
  - Ran `npm run -s module:test -- player-statistics`
  - Ran `npm run -s module:verify -- player-statistics`
  - Attempted `npm run lint`; it is blocked by the pre-existing out-of-scope `eqeqeq` error in [app/league/[id]/(tabs)/\_layout.tsx](<C:/winalyze/app/league/[id]/(tabs)/_layout.tsx>) at line 55.
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `player_general_stats`, `player_home_stats`, `player_away_stats`, and per90 rows still need a local/remote/staging database with real player-statistics data. The local thread verified the RPC contract, the removal of the per-field ranking query fan-out, and mocked highlight parity, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-25 - SQL Bundle League Matchday Read Model

- Status: completed
- Findings closed in bundle scope: [src/modules/leagues/matchday/screens/MatchdayScreen.tsx](C:/winalyze/src/modules/leagues/matchday/screens/MatchdayScreen.tsx) no longer orchestrates separate runtime queries for rounds, default round, fixtures, and penalty shootout event attachment. The Matchday tab now consumes one SQL read model with explicit RPC/schema validation while keeping round labels, i18n, navigation, feature flags, and UI rendering in TypeScript.
- Key changes: Added [supabase/migrations/20260425_0002_league_matchday_read_model.sql](C:/winalyze/supabase/migrations/20260425_0002_league_matchday_read_model.sql) with `get_league_matchday`, client-supplied day-window parameters, app-facing grants, lookup indexes on `fixtures`, and a shootout event lookup index. Reworked [src/modules/leagues/matchday/services/queries.ts](C:/winalyze/src/modules/leagues/matchday/services/queries.ts), [src/modules/leagues/matchday/services/adapters.ts](C:/winalyze/src/modules/leagues/matchday/services/adapters.ts), [src/modules/leagues/matchday/services/schemas.ts](C:/winalyze/src/modules/leagues/matchday/services/schemas.ts), [src/modules/leagues/matchday/hooks/useMatchdayMatches.ts](C:/winalyze/src/modules/leagues/matchday/hooks/useMatchdayMatches.ts), [src/modules/leagues/matchday/services/queryKeys.ts](C:/winalyze/src/modules/leagues/matchday/services/queryKeys.ts), focused matchday tests, and [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts) so runtime/tests/docs all describe the same matchday SQL boundary. Legacy focused query APIs remain exported for standalone use and existing prefetch tests.
- Validation:
  - Ran `npm run -s module:typecheck -- leagues-matchday`
  - Ran `npm run -s module:test -- leagues-matchday`
  - Ran `npm run -s module:verify -- leagues-matchday`
  - Attempted `npm run lint`; it is blocked by the pre-existing out-of-scope `eqeqeq` error in [app/league/[id]/(tabs)/\_layout.tsx](<C:/winalyze/app/league/[id]/(tabs)/_layout.tsx>) at line 55.
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `fixtures`, `teams`, `referees`, and `events` rows still need a local/remote/staging database with real matchday data. The local thread verified the RPC contract, the reduction of the main Matchday tab to one read-model query, domestic cup round ordering, default round semantics via client day windows, and mocked penalty shootout parity, but it did not have DB access for execution plans. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-25 - SQL Bundle Team Roster Read Model

- Status: completed
- Findings closed in bundle scope: [src/modules/team/roster/services/getRoster.ts](C:/winalyze/src/modules/team/roster/services/getRoster.ts) no longer loads `players`, then issues separate country, position, and coach queries with relationship fallback logic. The roster tab now consumes one SQL read model with explicit RPC/schema validation while keeping filters, search, localized labels, analytics, and UI rendering in TypeScript.
- Key changes: Added [supabase/migrations/20260425_0003_team_roster_read_model.sql](C:/winalyze/supabase/migrations/20260425_0003_team_roster_read_model.sql) with `get_team_roster`, app-facing grants, player/team-coach lookup indexes, country and position joins, coach resolution, role facts, and data-completeness counts. Reworked [src/modules/team/roster/services/getRoster.ts](C:/winalyze/src/modules/team/roster/services/getRoster.ts), [src/modules/team/roster/services/schemas.ts](C:/winalyze/src/modules/team/roster/services/schemas.ts), [src/modules/team/roster/types/index.ts](C:/winalyze/src/modules/team/roster/types/index.ts), [src/modules/team/roster/tests/getRoster.test.ts](C:/winalyze/src/modules/team/roster/tests/getRoster.test.ts), and [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts) so runtime/tests/docs describe the same roster SQL boundary.
- Validation:
  - Ran `npm run -s module:typecheck -- team-roster`
  - Ran `npm run -s module:lint -- team-roster`
  - Ran `npx jest --coverage=false --runInBand src/modules/team/roster/tests/getRoster.test.ts`
  - Ran `npx jest --config jest.config.cjs --ci --runInBand --detectOpenHandles --testPathPattern="src/modules/team/roster/(?:__tests__|tests)" --forceExit`
  - Attempted `npm run -s module:test -- team-roster`; it is blocked by Windows shell parsing of the existing unquoted `(?:__tests__|tests)` regex in `scripts/module-runner.js`.
  - Attempted `npm run lint`; it is blocked by the pre-existing out-of-scope `eqeqeq` error in [app/league/[id]/(tabs)/\_layout.tsx](<C:/winalyze/app/league/[id]/(tabs)/_layout.tsx>) at line 55.
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `players`, `countries`, `type`, `team_coaches`, and `coaches` rows still need a local/remote/staging database with real roster data. The local thread verified the RPC contract, the removal of the multi-query roster orchestration, and mocked parity for full rosters, missing metadata, optional coach, timeout retry, and invalid payload handling. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-25 - SQL Bundle Team Ideal Formation

- Status: completed
- Findings closed in bundle scope: [src/modules/team/formations/services/getIdealFormation.ts](C:/winalyze/src/modules/team/formations/services/getIdealFormation.ts) no longer downloads historical `lineups` rows with fixture/player joins and computes formation signatures, away mirroring, per-position frequencies, and unique player assignment in the runtime service. The formations tab now consumes one SQL read model with explicit RPC/schema validation while keeping localized placeholders, timeout/abort handling, analytics, and UI rendering in TypeScript.
- Key changes: Added [supabase/migrations/20260425_0004_team_ideal_formation.sql](C:/winalyze/supabase/migrations/20260425_0004_team_ideal_formation.sql) with `get_team_ideal_formation`, app-facing grants, a `lineups` lookup index, scope filtering, single-season fallback, away coordinate normalization, most-frequent signature selection, and duplicate-safe player assignment by position frequency. Reworked [src/modules/team/formations/services/getIdealFormation.ts](C:/winalyze/src/modules/team/formations/services/getIdealFormation.ts), [src/modules/team/formations/services/schemas.ts](C:/winalyze/src/modules/team/formations/services/schemas.ts), [getIdealFormation.service.test.ts](C:/winalyze/src/modules/team/formations/__tests__/getIdealFormation.service.test.ts), [src/modules/team/formations/README.md](C:/winalyze/src/modules/team/formations/README.md), [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts), and [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md) so runtime/tests/docs describe the same formation SQL boundary.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/team/formations/__tests__/getIdealFormation.service.test.ts src/modules/team/formations/__tests__/formation.utils.test.ts`
  - Ran `npm run -s module:typecheck -- team-formations`
  - Ran `npm run -s module:test -- team-formations`
  - Ran `npm run -s module:verify -- team-formations`
  - Ran `npm run lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `lineups`, `fixtures`, and `players` rows still need a local/remote/staging database with real formation history. The local thread verified the RPC contract, the removal of the bulk `lineups` fetch from the runtime service, and mocked parity for position mapping, TypeScript placeholders, error handling, and competition scope args. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-25 - SQL Bundle Homepage Header Search RPC Alignment

- Status: completed
- Findings closed in bundle scope: [src/modules/homepage/shared/search-bar/hooks/useSearch.ts](C:/winalyze/src/modules/homepage/shared/search-bar/hooks/useSearch.ts) no longer performs three separate legacy table queries for `teams`, `players`, and `referees`. Header/homepage search now uses the shared `home_search_entities` RPC contract with Zod validation.
- Key changes: Added [supabase/migrations/20260425_0005_homepage_header_search_rpc_alignment.sql](C:/winalyze/supabase/migrations/20260425_0005_homepage_header_search_rpc_alignment.sql) to extend `home_search_entities` with referee rows, add a normalized trigram referee search index, and preserve app-facing grants. Updated [src/modules/homepage/home/services/search.ts](C:/winalyze/src/modules/homepage/home/services/search.ts), schemas, homepage search UI/copy/i18n, and [src/modules/homepage/shared/search-bar/hooks/useSearch.ts](C:/winalyze/src/modules/homepage/shared/search-bar/hooks/useSearch.ts) so team/player/referee results share one ranked read model. Verified [app/components/Header.tsx](C:/winalyze/app/components/Header.tsx) is not currently imported by active routes, but its exported legacy hook path is now aligned if reactivated.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/homepage/home/__tests__/search.test.ts src/modules/homepage/home/__tests__/SearchResultsList.snapshot.test.tsx src/modules/homepage/shared/search-bar/hooks/useSearch.test.tsx`
  - Ran `npm run -s module:test -- homepage-home`
  - Ran `npm run -s module:verify -- homepage-home --skip-typecheck`
  - Ran `npm run -s typecheck`
  - Ran `npm run -s module:lint -- homepage-home`
  - Ran `npx eslint "src/modules/homepage/shared/search-bar/**/*.{ts,tsx}" app/components/Header.tsx`
  - Ran `npm run lint`
  - Attempted `npm run -s module:typecheck -- homepage-home`; it is blocked by the module runner config not including `src/types/assets.d.ts`, so `@/assets/images/*.png` imports fail there while the root typecheck passes.
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `teams`, `players`, and `referees` search rows still need a local/remote/staging database with real search data. The local thread verified the RPC contract, removed the legacy triple-query path, and covered team/player/referee behavior through focused tests. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-25 - SQL Bundle Route Header Read Models

- Status: completed
- Findings closed in bundle scope: [app/team/[id]/\_layout.tsx](C:/winalyze/app/team/[id]/_layout.tsx), [app/player/[id]/\_layout.tsx](C:/winalyze/app/player/[id]/_layout.tsx), [app/league/[id]/\_layout.tsx](C:/winalyze/app/league/[id]/_layout.tsx), and [app/match/[id]/\_layout.tsx](C:/winalyze/app/match/[id]/_layout.tsx) no longer orchestrate separate route-header table queries for identity, colors, competition options, standings rank, fixture context, and final-match events. The four route layouts now consume explicit SQL read models with shared Zod validation.
- Key changes: Added [supabase/migrations/20260425_0006_route_header_read_models.sql](C:/winalyze/supabase/migrations/20260425_0006_route_header_read_models.sql) with `get_team_header`, `get_player_header`, `get_league_header`, `get_match_header`, app-facing grants, and lookup indexes on `league_teams`, `standings`, and `events`. Added [src/modules/route-headers/services/readModels.ts](C:/winalyze/src/modules/route-headers/services/readModels.ts), [schemas.ts](C:/winalyze/src/modules/route-headers/services/schemas.ts), focused tests, and generated Supabase function typing in [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts). Provider context, competition selection, hidden-league filtering, fallback UX, match timeout/abort behavior, market picker state, navigation, i18n, and rendering remain in TypeScript.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/route-headers/__tests__/readModels.test.ts`
  - Ran `npm run -s typecheck`
  - Ran `npx eslint "app/team/[id]/_layout.tsx" "app/player/[id]/_layout.tsx" "app/league/[id]/_layout.tsx" "app/match/[id]/_layout.tsx" "src/modules/route-headers/**/*.{ts,tsx}"`
  - Ran `npm run -s lint`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, and measured payload/latency on representative `teams`, `players`, `leagues`, `fixtures`, `league_teams`, `standings`, and `events` rows still need a local/remote/staging database with real route-header data. The local thread verified the RPC contracts, reduced each route layout to one read-model query, and covered team/player/league headers, final match events/penalty shootout, upcoming match empty event buckets, hidden-league filtering, and explicit query errors through focused tests. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-26 - SQL Bundle Home Leagues Color Projection

- Status: completed
- Findings closed in bundle scope: [src/modules/homepage/home/services/getLeagues.ts](C:/winalyze/src/modules/homepage/home/services/getLeagues.ts) no longer reads `league_colors` separately and merges color data in TypeScript after the primary `leagues` query. The homepage leagues list now consumes one read-only SQL view with explicit Zod validation.
- Key changes: Added [supabase/migrations/20260426_0001_home_leagues_color_projection.sql](C:/winalyze/supabase/migrations/20260426_0001_home_leagues_color_projection.sql) with `home_leagues_with_colors`, `security_invoker`, app-facing grants, and a view comment describing the SQL/TypeScript boundary. Updated [src/modules/homepage/home/services/getLeagues.ts](C:/winalyze/src/modules/homepage/home/services/getLeagues.ts), [src/modules/homepage/home/services/schemas.ts](C:/winalyze/src/modules/homepage/home/services/schemas.ts), [src/modules/homepage/home/**tests**/getLeagues.test.ts](C:/winalyze/src/modules/homepage/home/__tests__/getLeagues.test.ts), and [src/types/supabase.ts](C:/winalyze/src/types/supabase.ts) so runtime/tests/types use the same `home_leagues_with_colors` projection. Hidden league filtering, URL validation, favorites, country grouping, fallback UI, analytics, and rendering remain in TypeScript.
- Validation:
  - Ran `npx jest --coverage=false --runInBand src/modules/homepage/home/__tests__/getLeagues.test.ts`
  - Ran `npm run -s module:lint -- homepage-home`
  - Ran `npm run -s module:test -- homepage-home`
  - Ran `npm run -s module:verify -- homepage-home --skip-typecheck`
  - Ran `npm run -s typecheck`
  - Ran `npx eslint "src/modules/homepage/home/services/getLeagues.ts" "src/modules/homepage/home/services/schemas.ts" "src/modules/homepage/home/__tests__/getLeagues.test.ts"`
  - Ran `npm run -s lint`
  - Attempted `npm run -s module:typecheck -- homepage-home`; it is still blocked by the existing module tsconfig asset gap where `src/shared/assets/images.ts` cannot resolve `@/assets/images/*.png`, while root `npm run -s typecheck` passes.
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
  - Attempted `npm run -s verify:supabase-types`; it could not run because `SUPABASE_PROJECT_ID` is not set.
- Residual follow-ups: `EXPLAIN ANALYZE`, Supabase DB lint, generated-type verification through a configured Supabase project, and measured payload/latency on representative `leagues`, `countries`, and `league_colors` rows still need a local/remote/staging database with real homepage league data. The local thread verified the view contract, the removal of the color-query merge path, missing color/country metadata behavior, hidden league filtering, and query error handling through focused tests. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-26 - SQL Bundle Team Shot Heatmap Buckets

- Status: completed as measured/no-op
- Findings closed in bundle scope: `team-shot-heatmap-buckets-sql` was explicitly conditional on real coordinate payload volume. Remote aggregate measurement found `public.ballcoordinates` has `0` total rows and `0` valid heatmap rows, so the SQL bucket/RPC refactor is not justified yet. `src/modules/team/statistics/services/getShotCoordinates.ts` and `src/modules/team/statistics/hooks/useShotHeatmap.ts` remain unchanged.
- Key changes: Updated [docs/codex/sql-refactor-candidates.md](C:/winalyze/docs/codex/sql-refactor-candidates.md) to mark the candidate complete as measured, record the remote row counts, and document the threshold for reopening the RPC path. No migration, generated Supabase type, adapter, or runtime service was added.
- Validation:
  - Ran a remote aggregate measurement through the configured Supabase pooler against `public.ballcoordinates` and `public.fixtures`: `0` total rows, `0` valid rows, `0` teams, `0` fixtures, no top team/scope rows, and `0` average sampled JSON bytes.
  - Reviewed [src/modules/team/statistics/services/getShotCoordinates.ts](C:/winalyze/src/modules/team/statistics/services/getShotCoordinates.ts) and [src/modules/team/statistics/hooks/useShotHeatmap.ts](C:/winalyze/src/modules/team/statistics/hooks/useShotHeatmap.ts): existing behavior already handles empty data, missing table, competition scope filtering, and client downsampling thresholds at 2000/4000 raw shots.
  - Ran `npm run -s module:lint -- team-statistics`
  - Ran `npm run -s module:typecheck -- team-statistics`
  - Ran `npx jest --coverage=false --runInBand src/modules/team/statistics/__tests__/getShotCoordinates.spec.ts src/modules/team/statistics/__tests__/useShotHeatmap.spec.tsx`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: repeat the aggregate measurement after `ballcoordinates` is populated. Only consider `get_team_shot_heatmap(team_id, league_ids, season_id, grid_size)` if a representative team/scope has at least 2000 valid coordinate rows, then require visual parity and a raw fallback during transition. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source was `docs/codex/sql-refactor-candidates.md` plus current Codex journals.

## 2026-04-28 - E2E Bundle 01 Legacy E2E Reset And Tool Decision

- Status: completed
- Findings closed in bundle scope: the old Detox attempt is no longer exposed through active npm scripts, `detox.config.js`, root `e2e/` Jest config/types, or the legacy homepage Price `.e2e.test.js` flow. The new operative E2E policy points to the roadmap and Maestro-first black-box flow work.
- Key changes: removed `e2e:build:android` and `e2e:android` from [package.json](C:/winalyze/package.json), removed the `detox` devDependency and refreshed [package-lock.json](C:/winalyze/package-lock.json), deleted the legacy Detox config/test files, and updated [docs/testing-taxonomy.md](C:/winalyze/docs/testing-taxonomy.md) plus [docs/codex/e2e-release-roadmap.md](C:/winalyze/docs/codex/e2e-release-roadmap.md) with the Maestro-vs-Detox decision and supersedure policy.
- Validation:
  - Ran `npm install --package-lock-only --ignore-scripts`
  - Ran `npm run lint`
  - Ran `npm run typecheck`
  - Manually verified `package.json` exposes no `e2e`/`detox` scripts and `package.json`/`package-lock.json` contain no `detox` package reference.
  - Manually verified `detox.config.js`, `e2e/`, and `src/modules/homepage/price/__tests__/e2e/` are absent from the working tree.
- Residual follow-ups: historical Detox mentions remain in ADR/TODO/summary files, `.github/copilot-instructions.md`, and one Android AVD preference name in `scripts/android-tooling.cjs`; they were outside the allowed file scope for this bundle. The roadmap and taxonomy now explicitly supersede those references, and a later docs/tooling hygiene bundle can rename or prune them if desired. `docs/AUDIT/PROJECT_RELEASE_AUDIT.md` remains absent, so the operative source for this E2E thread was `docs/codex/e2e-release-roadmap.md` plus current Codex journals.

## 2026-05-03 - E2E Bundle 10 Release Gate, Reports And Flake Hardening

- Status: completed locally; remote EAS execution remains administratively blocked by the Expo/EAS plan for Maestro jobs.
- Key changes: Added the manual EAS workflow `.eas/workflows/e2e-p0-android.yml`, the local `npm run e2e:p0:android` gate with JUnit output under `.tmp/maestro`, EAS `preview` environment binding for the `e2e-test` profile, `MAESTRO_E2E_*` runner aliases for Maestro/EAS compatibility, and `docs/codex/e2e-release-gate.md` with artifact, flake/quarantine, and release-candidate checklist policy.
- Validation:
  - Ran JSON parse checks for `package.json` and `eas.json`.
  - Ran `npx prettier --check` on the touched Maestro, EAS, package, and E2E docs files.
  - Ran Maestro `check-syntax` on all seven P0 flow files.
  - Ran `node scripts/e2e-contract-check.cjs` against Supabase E2E project `sxoipzvinbzdwaopjvha`.
  - Ran `npm run e2e:p0:android` twice on the Android emulator with the installed E2E build: `7/7` P0 flows passed in about `8m03s`, then `7/7` passed again in about `7m56s`.
  - Ran a temporary intentional Maestro failure and confirmed the JUnit failure message identified the missing selector: `screen.e2e.intentional-missing`.
  - User linked the repo to `@winalyzeapp/winalyze` with EAS project id `0c39fd3b-9e77-47a7-98fe-521b6551002d`.
  - Updated `.eas/workflows/e2e-p0-android.yml` so `workflow_dispatch` is an explicit object, matching the validator requirement.
  - Re-ran `eas workflow:validate .eas/workflows/e2e-p0-android.yml --non-interactive`; EAS now reaches account validation and blocks the remote Maestro job with `Running maestro_test jobs requires a paid plan`.
  - Ran `npx expo config --type public --json` and confirmed the linked public config resolves with slug `winalyze`, owner `winalyzeapp`, and project id `0c39fd3b-9e77-47a7-98fe-521b6551002d`.
- Residual follow-ups: upgrade/enable an Expo/EAS plan that supports Maestro jobs or keep the local `npm run e2e:p0:android` gate as the release blocker until remote Maestro is available; configure the EAS `preview` environment with `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `E2E_TEST_EMAIL`, and `E2E_TEST_PASSWORD`; then run the manual workflow on the next release candidate. Local Maestro artifacts from authenticated runs were removed after recording the validation outcome.

## 2026-06-02 - Release Publication Resume And EAS/Sentry Hardening

- Status: completed locally; EAS production environment variables are configured and remote production builds can be retried.
- Context restored: the unpublished release-prep diff still contains the WinAlyze identity cleanup, hidden pricing tab, visible account tab, removal of stale ADR/TODO/SUMMARY docs, removal of the unused starter devtools dependency, and EAS/Sentry runtime configuration.
- EAS finding: `eas build:list --platform all --limit 5` shows the production builds from 2026-05-10 failed for Android build `38bf968c-173c-48a5-bed4-3b01fe1e800d` and iOS build `14da12ea-7984-4847-a7e4-b4851b59ad1e`. Android failed at `:app:createBundleReleaseJsAndAssets_SentryUpload_com.winalyze.app@1.0.0+3_3`; iOS failed in Xcode/fastlane. Both failures require `SENTRY_AUTH_TOKEN` for Sentry sourcemap upload.
- Environment finding: `eas env:list --environment production` now shows `EXPO_PUBLIC_APP_ENV`, `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_SENTRY_DSN`, and secret `SENTRY_AUTH_TOKEN`. Values were created from local release env without printing secrets in chat.
- Key changes: Added `.easignore` to keep `node_modules/`, `.tmp/`, coverage, docs/tooling, and native build outputs out of EAS archives; cleaned duplicate Android permission declarations in `app.json`; added `android/.kotlin/` to `.gitignore`/`.easignore`; removed a local sensitive shell log; updated Expo SDK 54 package patch versions; added missing `expo-linking`; removed `@types/react-native`; documented EAS env commands and the May build failure in `docs/codex/release-readiness-checklist.md`.
- Validation:
  - Ran `npx expo install --check`: dependencies are up to date.
  - Ran `npx expo-doctor`: 17/18 checks pass; only the expected non-CNG warning remains because native folders are present.
  - Ran `npm run typecheck`.
  - Ran `npm run lint`.
  - Ran focused Jest for `app/homepage/(tabs)/__tests__/release-surface.route.test.tsx` and `src/core/config/__tests__/env.bootstrap.test.ts`.
  - Verified `android/app/src/main/AndroidManifest.xml` declares only `INTERNET` and `VIBRATE`.
  - Attempted local `:app:assembleRelease` with `SENTRY_DISABLE_AUTO_UPLOAD=true`; it exceeded the tool timeout and is not counted as a passing validation. Stale Android build outputs from the old starter package were removed afterward.
- Residual follow-ups: rerun production builds, verify Sentry sourcemap upload, inspect final Android permissions from the produced artifact, then submit via App Store Connect and Google Play Console.

## 2026-06-10 - Duels Upcoming Shell Polish And Cross-League Analysis

- Status: completed locally.
- Key changes: `src/modules/homepage/duels/screens/DuelsAdhocScreen.tsx` now keeps the match-upcoming shell for ad-hoc duels while passing separate `homeLeagueId` and `awayLeagueId` into the analysis tab. `src/app-lib/match/MatchHeader.tsx` hides synthetic match metadata, round, referee, and stadium rows so Duels no longer shows fake `Duelli | Ad hoc`, `Confronto`, `N/D`, or `Stadio N/D` header data. `src/modules/match/upcoming/analysis/**` now supports team-specific league filters for statistics and classic analysis, preserving the single-`leagueId` path for real upcoming fixtures.
- Validation:
  - Ran `npm run module:verify -- homepage-duels`
  - Ran `npm run module:verify -- match-upcoming-analysis`
  - Ran `npx jest src/app-lib/match/__tests__/MatchHeader.hiddenLeague.test.tsx --runInBand --no-coverage`
  - Ran `npx eslint src/app-lib/match/MatchHeader.tsx src/app-lib/match/MatchContext.tsx src/app-lib/match/__tests__/MatchHeader.hiddenLeague.test.tsx`
- Residual follow-ups: none identified for this route polish. Manual device QA should confirm that cross-league Duels analysis now shows both teams' columns with real league-specific histories.

## 2026-06-10 - Homepage Today Date Navigation

- Status: completed locally.
- Key changes: `src/modules/homepage/today/screens/TodayScreen.tsx` now drives the matches query from a selected date instead of a fixed "today" range. The header exposes previous/next day controls, a central date label, and an inline calendar month picker for direct date selection. `src/modules/homepage/today/utils/dateRange.ts` now provides reusable local-day helpers, and today i18n strings now describe date-scoped empty states.
- Validation:
  - Ran `npm run module:test -- homepage-today`
  - Ran `npm run module:lint -- homepage-today`
  - Ran `npm run module:typecheck -- homepage-today`
  - Ran `npm run module:verify -- homepage-today`
- Residual follow-ups: manual device QA should confirm the header spacing and calendar panel on the smallest supported viewport. The module tests still emit the pre-existing Jest storage fallback warning from `persist.ts`, but the suite passes.

## 2026-06-10 - Leagues Matchday Default Round Windows

- Status: completed locally.
- Key changes: `src/modules/leagues/matchday/services/queries.ts` now resolves the default round from round date windows: current-day fixture first, active round window second, next future round third, and final available round when the season is complete. Added `supabase/migrations/20260610_0001_league_matchday_default_round_windows.sql` to apply the same behavior to the `get_league_matchday` RPC used by the Matchday screen. The SQL resolver now mirrors TypeScript by falling back from `round` to `name_round` in classic mode when `round` is empty, and it no longer stops at `null` when the current date window contains rows without a valid round but later valid windows exist. `src/modules/leagues/matchday/services/queryKeys.ts` now versions the read-model/default-round keys so persisted MMKV query cache cannot keep serving the old `defaultRound: null` payload after the RPC upgrade. Focused tests now cover active multi-day matchdays, gaps between rounds, domestic cup `name_round`, classic `name_round` fallback, invalid data, and completed seasons.
- Validation:
  - Ran `npx jest src/modules/leagues/matchday/__tests__/queries.defaultRound.test.ts --runInBand --no-coverage`
  - Ran `npm run module:verify -- leagues-matchday`
  - Attempted `npx supabase db lint --local`; it could not connect because the local Postgres service on `127.0.0.1:54322` was not running.
- Residual follow-ups: run Supabase DB lint and, ideally, a staging RPC smoke check once a Supabase database is available. Manual QA should confirm finished leagues open the last matchday and in-progress leagues open the active or next matchday according to real fixture dates.

## 2026-08-24 - BUNDLE-56 Validation Checkpoint

- Status: implementation validated against an isolated schema-only dump of the hosted project; production deployment remains blocked on migration-history reconciliation.
- Evidence: the hosted anonymous REST surface returned one calibrator identifier (`206`, `Content-Range: 0-0/16`) before remediation; no model payload was read. The candidate migration plus 24-assertion pgTAP test passed after a fresh reset of the isolated hosted-schema baseline.
- Root cause discovered: the active repository chain fails at `20250103000006_create_basic_rls_policies.sql` because `public.leagues` does not yet exist, while the hosted history contains 91 later migrations not reproducible from the repository.
- Decision: do not repair away the hosted history and do not push with `--include-all`. Execute `BUNDLE-57` first using a consolidated baseline and preserved history markers, then return to the BUNDLE-56 hosted verification.

## 2026-08-24 - BUNDLE-57 Supabase Production Baseline

- Status: completed.
- Key changes: archived 64 previous local migrations and exact SQL recovered from all 91 hosted migration-history rows; replaced the broken active chain with matching no-op history markers, schema-only baseline `20260822165712`, non-destructive plan seed `20260822165713`, and preserved hosted role timeouts in `supabase/roles.sql`.
- Recovery evidence: read-only roles/schema/history backups and ACL/policy snapshots are stored under ignored `.tmp/`; the production schema was dumped twice before deployment and both files had SHA-256 `caf0e346d42b9e23c08aaeb51b6ee6fb9532aa32d0706da776c958167b518396`.
- Validation:
  - `npx supabase db reset --local --no-seed` passed from the repository.
  - Local reference plan check returned `bronze:0,silver:1,gold:2`.
  - Before reconciliation, hosted dry-run listed baseline, plan seed, and hardening only.
  - Marked only baseline version `20260822165712` applied; kept all 91 hosted history rows.
  - After reconciliation, hosted dry-run listed only the plan seed and hardening.
  - Final hosted migration state is 94/94 aligned and the dry-run is empty.
- Residual: `supabase db lint --local` reports 11 pre-existing stored-function errors, one warning, and ten extra warnings; this is the next database remediation block.

## 2026-08-24 - BUNDLE-56 Prediction Pipeline Access Hardening

- Status: completed and deployed.
- Key changes: enabled RLS on prediction emissions, settlements, and calibrators; removed every client policy; revoked table/sequence privileges from `PUBLIC`, `anon`, and `authenticated`; preserved explicit service-role access; added a 24-assertion pgTAP regression suite.
- Validation:
  - Fresh repository reset passed and the pgTAP suite passed 24/24.
  - Hosted post-deployment query found zero client policies, zero client ACL entries, RLS enabled on 3/3 tables, and service-role CRUD on 3/3 tables.
  - The original anonymous calibrator request changed from HTTP 206 with one identifier to HTTP 401 / PostgreSQL `42501` with no row data.
  - Codex Security fix evidence was recorded in the original scan artifact directory at `artifacts/fix_report.md`.
- Residual: historical prediction-row integrity was not proven and is not implied by closing the access boundary.

## 2026-08-24 - BUNDLE-58 Database Function Contract Validation

- Status: completed and deployed.
- Key changes: repaired four hosted stored-function contract defects in migration `20260824215253`; added a 20-assertion pgTAP suite covering the corrected contracts plus every temporary-table lint case.
- Validation:
  - Fresh `npx supabase db reset --local --no-seed` passed.
  - Prediction access pgTAP passed 24/24 and function-contract pgTAP passed 20/20.
  - Local and hosted lint decreased from 11 to 7 errors; all seven remaining temporary-relation diagnostics have successful runtime probes and are classified as analyzer limitations.
  - Codex Security diff scan `eeaf4c9f-c3bd-4b7b-8864-017d3cd19612` completed with full changed-source coverage and zero findings.
  - Hosted structural checks preserved all four signatures, owner `postgres`, invoker security mode, and ACLs; a rollback-safe hosted settlement probe passed and left no fixture/emission rows.
  - Hosted history is aligned at 95/95 and the final `db push --linked --dry-run` is empty.
- Recovery: ignored rollback SQL hash `34f835e25ecc55765d9196a5dd05038d115c8324c90880e08480d8d547127f7f`; its four function definitions were successfully parsed in a rolled-back local transaction.
- Residual: caller-validate and remove inherited client EXECUTE grants from the three mutable legacy RPCs before relying on them as a durable production boundary.

## 2026-08-24 - BUNDLE-59 Mutable Internal RPC Execute Hardening

- Status: completed and deployed.
- Key changes: expanded the known three-RPC ACL debt into an explicit 35-signature inventory and revoked EXECUTE from `PUBLIC`, `anon`, and `authenticated` without changing bodies, owners, signatures, security mode, table ACLs, RLS, cron, or triggers.
- Caller evidence: no runtime repository caller, nested SQL-function caller, or hosted cron reference requires client execution; all four targeted trigger functions remain bound.
- Validation:
  - Fresh local reset passed; database pgTAP passed 24/24, 20/20, and 8/8.
  - Codex Security scan `82d9c9e0-0c3c-407e-86fd-8824baf2752c` completed with full changed-source coverage and zero findings.
  - Hosted ACL result: client grants 0/105 possible role/signature pairs; service-role 35/35; owner 35/35; SECURITY INVOKER 35/35; trigger bindings 4/4.
  - Anonymous REST returns HTTP 401 / `42501` for calibration refresh, fixture settlement, and settlement sync; generic upsert is not exposed to `anon` (HTTP 404 / `PGRST202`).
  - Hosted lint remains at the seven dynamically disproven temp-table diagnostics; history is 96/96 and final dry-run is empty.
- Recovery: pre-change ACL capture hash `f8281279068c03cc6d57d8164db0810541db9563a5cbb20e89adedbcbdd4ba13`; explicit rollback SQL hash `16d92f538904cab0e14fa02448d46feeb02b2a1719ed300d7b5bd44b8853f1c1`.
- Residual: continue the original audit's authentication, account-deletion, and WinAI entitlement boundaries before introducing automated production database deployment.

## 2026-08-24 - BUNDLE-60 Auth Session Resilience

- Status: completed locally.
- Key changes: made SecureStore deletion failures observable; added bounded exhaustive deletion and read-back verification for the Supabase session, PKCE verifier, split-user key, manifests, and chunks; made logout surface remote or local-cleanup failure; bounded and hardened callback decoding; added deterministic invalid-link screen states.
- Validation:
  - Focused Jest passed 5 suites and 27/27 tests.
  - Changed-file ESLint, Prettier, and root TypeScript checks passed.
  - Full Jest passed 426 suites / 1865 tests; two unrelated suites failed on obsolete migration filenames and are scheduled for the next isolated repair.
  - Codex Security diff scan `55707cd3-330b-4ed1-90c7-a2ef6b04ca58` completed with 12/12 changed source/test files reviewed and zero findings. TAC advisory status was unavailable because its connector was not linked.
- Closed findings: logout false success `csf_7eb6b6ce802d0fb5a14af927` and malformed callback crash `csf_bea0117b5b4fedcc7eb275c0`.
- Residual: `winalyze://` remains a claimable custom scheme, not a verified origin. A real HTTPS domain, association files, hosted Supabase Auth configuration, and device tests are required before closing that separate finding.

## 2026-08-24 - Production Baseline Static-Test Reference Repair

- Status: completed locally.
- Root cause: two tests referenced nonexistent pre-reconciliation timestamps. Pointing them at the active files first exposed that those files are intentionally no-op history markers, so simply renaming the path would have produced a misleading test.
- Fix: both tests now isolate and assert the relevant function definition inside supported schema baseline `20260822165712`; the player-rank test also verifies the baseline's current quoted function grant.
- Validation: focused Jest passed 2 suites / 19 tests; focused Prettier and ESLint passed; full Jest passed 428 suites / 1867 tests with one intentional skip and 3/3 snapshots.
- Residual: no runtime or database migration changed. Continue with the verified-link and entitlement security boundaries.
