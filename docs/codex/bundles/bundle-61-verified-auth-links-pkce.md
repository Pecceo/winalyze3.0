# BUNDLE-61 Verified Auth Links and PKCE

> Historical checkpoint: this document preserves the goals, evidence, and release gates recorded for `BUNDLE-61`. The later operational result and current release boundary are maintained in `docs/operations/PRODUCTION_READINESS_STATUS.md`; they must not be inferred from this checkpoint alone.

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

## Hosted Supabase state and final cutover

- Hosted project: `qxzlnjjzvljtdyewyjhb`.
- Site URL: `https://winalyze.it`.
- Email templates use Supabase's `ConfirmationURL`, so PKCE verification redirects to the selected allowlisted callback with a short-lived code rather than URL bearer tokens.
- On 2026-08-25, after inspecting both signed production artifacts, the Management API update changed only `uri_allow_list`; no SMTP or other Auth configuration field was round-tripped.
- A fresh Management API GET verified that the hosted redirect allowlist is now exactly:
  - `https://winalyze.it/auth/confirm`
  - `https://winalyze.it/auth/reset-password`
- Both legacy `winalyze://` entries were removed. The hosted custom-scheme callback boundary is therefore closed.

## Signed production artifacts

- Android EAS production build `b967eebf-a9f0-47b2-9d29-d0ab3aa41155`, version code `22`: `FINISHED`.
  - AAB SHA-256: `A4B73E996EBB37421B9BCE7A9ED20267C810D9BD1D1FF0C6A8E5435A701F9884`.
  - `keytool -printcert -jarfile` reports signer SHA-256 `87:C4:14:4E:13:60:AA:3B:9F:25:0C:4C:4F:81:C8:B9:0F:9C:DA:A7:AF:86:D9:E7:75:25:32:95:7B:CA:47:4D`, matching the live Digital Asset Links statement.
  - Bundletool inspection of the signed AAB manifest reports exactly two `android:autoVerify="true"` filters: `https://winalyze.it/auth/confirm` and `https://winalyze.it/auth/reset-password`.
- iOS EAS production build `071162d6-4dd1-4c80-8960-c63ca3b16fd3`, build number `24`: `FINISHED`.
  - IPA SHA-256: `91E3B93D36D14C01BB9E3DF4AB529B6238DAE933812FDD450C0BADFD7A2345D7`.
  - Direct Mach-O code-signature inspection reports application identifier `6J535B35NZ.com.winalyze.app`, signed entitlement `com.apple.developer.associated-domains = applinks:winalyze.it`, and `get-task-allow = false`.
- Public-store checks found no released app: Apple Lookup returned zero results for `com.winalyze.app`, Google Play's public details endpoint returned HTTP 404, and App Store Connect reports no live, in-review, or pending-release version.
- Android build 22 was submitted only to Google Play's `internal` testing track:
  - EAS submission `f131b462-c2ce-4ab3-aefb-499e031e829d`: `FINISHED`;
  - release status: `COMPLETED` on `internal`, not production.
- iOS build 24 was submitted only to TestFlight internal testing:
  - EAS submission `38a61d97-ce56-4a2e-a44c-ed92ec8603e0`: `FINISHED`;
  - Apple processing state: `VALID`;
  - internal state: `IN_BETA_TESTING`;
  - external state: `READY_FOR_BETA_SUBMISSION`; it was not submitted for external Beta App Review or App Store review.
- Older internal Android/TestFlight builds exist and can still contain the former custom-scheme implementation. Internal testers must update to Android 22 or iOS 24 before testing Auth callbacks.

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

1. Internal testers must install Android version code 22 and iOS build 24, initiate each Auth flow on that same device/app installation, and tap fresh confirmation/recovery emails. Confirm direct app routing, successful PKCE exchange, flow mismatch rejection, one-time-code behavior, and browser fallback when the app is absent. PKCE intentionally rejects a callback opened on a different device or after reinstalling the initiating app because that installation no longer has the matching verifier.
2. Only after the physical-device gate may `csf_c166ef05f8b2563da63e8de5` be marked closed end to end. Signed-artifact, domain-association, server-allowlist, parser, and PKCE controls are already verified.

## Rollback

- Code rollback: revert the BUNDLE-61 app commit and rebuild native artifacts; do not re-enable URL bearer-token parsing.
- Domain rollback: revert site commit `0ff8624` only if the native rollout is also halted; removing live association files while verified-link binaries are active would break routing.
- Hosted rollback: retain the HTTPS entries. Re-adding a claimable custom scheme is not an acceptable security rollback; issue a fixed verified-link binary or use the HTTPS browser fallback instead.

## Status

- Code, domain deployment, hosted final cutover, dependency audit, tests, Expo export, signed Android/iOS artifact inspection, internal-track distribution, and Codex Security diff review: complete.
- Physical-device Auth tap tests: pending. No Android device is connected to the current workstation, and iOS device execution is not available from this Windows environment.

## Post-checkpoint operational update

- On 2026-08-28, after this checkpoint, a real Android confirmation-email test reached the HTTPS callback in the browser and did not open the app. The test failed; it is not merely pending.
- The current repository parser now accepts the exact `winalyze://auth/confirm?code=...` and `winalyze://auth/reset-password?code=...` one-time PKCE handoff shapes while continuing to reject bearer-token fragments. This later implementation supersedes the bundle's original no-custom-scheme parser invariant without rewriting the bundle history.
- The required site handoff and a new Android closed-test build have not been deployed or submitted. The Auth finding therefore remains release-blocking until both are available and a fresh device test passes. See `docs/operations/PRODUCTION_READINESS_STATUS.md` for the current operational source of truth.
