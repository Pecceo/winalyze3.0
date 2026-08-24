# BUNDLE-61 Verified Auth Links and PKCE

## Finding and production boundary

- Codex Security finding `csf_c166ef05f8b2563da63e8de5`: confirmation and password-recovery callbacks used the claimable `winalyze://` custom scheme and accepted bearer session tokens from the URL.
- A custom scheme is not an ownership proof: another installed app can register the same scheme. Sensitive callbacks therefore require HTTPS Universal Links/App Links bound to the real domain plus PKCE authorization-code exchange.
- The repository change alone is insufficient. Closure also requires live association files, the hosted Supabase redirect allowlist, new signed native artifacts, removal of legacy custom-scheme redirects, and device-level routing checks.

## Goals and invariants

- Emit only `https://winalyze.it/auth/confirm` and `https://winalyze.it/auth/reset-password` from application Auth flows.
- Accept exactly one bounded `code` query parameter from the exact HTTPS origin and expected path; reject fragments, bearer tokens, custom schemes, userinfo, alternate hosts/ports, path variants, duplicates, extra parameters, control characters, malformed input, and oversized input.
- Exchange the code through Supabase Auth PKCE and bind the installed session to the expected callback type (`PASSWORD_RECOVERY` only for recovery; no recovery marker for confirmation).
- On a flow mismatch or incomplete exchange, sign out locally and exhaustively purge the complete Supabase Auth storage-key family.
- Preserve a complete platform Web Crypto implementation; otherwise install only Expo's native CSPRNG and SHA-256 digest fallback. Never substitute weak randomness or a weaker digest.
- Keep privileged Supabase/database credentials out of EAS and the client bundle.

## Repository changes

- Native link declarations:
  - `app.json`: iOS associated domain and exact verified Android intent filters.
  - `android/app/src/main/AndroidManifest.xml`: the same exact filters are mirrored because the tracked Android project prevents EAS CNG from regenerating this manifest.
- Auth implementation:
  - central HTTPS callback builder in `src/core/auth/links.ts`;
  - Supabase client switched to `flowType: 'pkce'`;
  - secure Expo Crypto fallback installed before Supabase Auth initialization;
  - callback screens consume the raw current link through `expo-linking`, parse it fail-closed, and exchange only the PKCE code;
  - the former URL bearer-token parser and `setSession` callback sink were deleted.
- Dependency hardening:
  - Expo 57 patch releases aligned;
  - TanStack Query packages aligned to one `query-core` version;
  - vulnerable Metro transitive versions pinned to the fixed `0.84.5` family;
  - `expo-auth-session` removed because it is no longer used; `expo-crypto` added explicitly.

## Verified web-domain deployment

- Site repository: `https://github.com/Pecceo/winalyze-site`.
- Site commit: `0ff8624 feat(auth): publish verified app link associations` on `main`.
- GitHub build run `32780542823`: successful.
- IONOS Deploy Now run `32780593303`: successful.
- Live association endpoints return HTTP 200 without redirects and `application/json`:
  - `https://winalyze.it/.well-known/apple-app-site-association`
  - `https://winalyze.it/.well-known/assetlinks.json`
- Apple CDN resolves `winalyze.it` to Team/App ID `6J535B35NZ.com.winalyze.app` for the two exact Auth paths.
- Google Digital Asset Links resolves package `com.winalyze.app` with SHA-256 certificate fingerprint `87:C4:14:4E:13:60:AA:3B:9F:25:0C:4C:4F:81:C8:B9:0F:9C:DA:A7:AF:86:D9:E7:75:25:32:95:7B:CA:47:4D`.
- Browser fallbacks exist for both Auth paths and send `noindex`, `nofollow`, and `no-referrer` metadata. They do not redirect to a custom scheme and do not process callback data in JavaScript.

## Hosted Supabase state and staged rollout

- Hosted project: `qxzlnjjzvljtdyewyjhb`.
- Site URL: `https://winalyze.it`.
- Email templates use Supabase's `ConfirmationURL`, so PKCE verification redirects to the selected allowlisted callback with a short-lived code rather than URL bearer tokens.
- The two HTTPS callbacks are present in the hosted redirect allowlist.
- The two legacy `winalyze://` entries are temporarily retained only until the new Android/iOS artifacts are built and inspected. This is an intentionally open security boundary, not a completed remediation: an attacker can still request an allowlisted legacy redirect outside the new client while those entries exist.
- Final cutover must remove both custom-scheme entries before this finding is marked closed end to end.

## Validation completed before native build

- Full repository verification: ESLint and TypeScript passed; 430 test suites passed with 1 intentional skip; 1,893 tests passed with 1 intentional skip; 3 snapshots passed.
- Expo export succeeded for Android, iOS, and web (109 static routes).
- Android `:app:processReleaseMainManifest` succeeded with local Sentry upload disabled only for this verification command. The merged release manifest contains exactly two `android:autoVerify="true"` filters:
  - `https://winalyze.it/auth/confirm`
  - `https://winalyze.it/auth/reset-password`
- `npm audit --audit-level=low`: zero vulnerabilities.
- `npx expo install --check`: dependencies up to date.
- Expo Doctor: 20/21 checks passed. The sole warning is the expected tracked-native-directory/app-config synchronization warning; the relevant Android manifest was mirrored and release-merged explicitly, while iOS remains CNG-managed.
- Codex Security diff scan `886932ef-2773-44d9-aa4b-f672ab65d461`: 22/22 changed files reviewed, zero code findings. Coverage remains partial only for the hosted cutover and physical-device checks. TAC status could not be verified because the advisory connector was not connected.

## Remaining release gates

1. Commit the bundle and produce new signed Android and iOS EAS artifacts; an OTA update cannot add Android intent filters or iOS associated-domain entitlements.
2. Inspect the Android signer/merged manifest and the iOS `com.apple.developer.associated-domains` entitlement in the signed artifacts.
3. Remove both legacy custom-scheme redirects from hosted Supabase and verify the resulting exact two-entry HTTPS allowlist.
4. Install the new artifacts and tap real confirmation/recovery emails on physical Android and iOS devices. Confirm direct app routing, successful PKCE exchange, flow mismatch rejection, one-time-code behavior, and browser fallback when the app is absent.
5. Only after gates 1-4 may `csf_c166ef05f8b2563da63e8de5` be marked closed.

## Rollback

- Code rollback: revert the BUNDLE-61 app commit and rebuild native artifacts; do not re-enable URL bearer-token parsing.
- Domain rollback: revert site commit `0ff8624` only if the native rollout is also halted; removing live association files while verified-link binaries are active would break routing.
- Hosted rollback before final cutover: retain the HTTPS entries and pause removal of legacy entries. After final cutover, re-adding a claimable custom scheme is not an acceptable security rollback; issue a fixed verified-link binary or use the HTTPS browser fallback instead.

## Status

- Code, domain deployment, hosted HTTPS staging, dependency audit, tests, Expo export, Android merged-manifest validation, and Codex Security diff review: complete.
- Signed native build inspection, legacy redirect removal, and physical-device Auth tap tests: pending release gates.
