# Maestro E2E Harness

This directory contains the release-facing black-box E2E flows described in
`docs/codex/e2e-release-roadmap.md`.

## Conventions

- Flow files use `p0-XX-<journey>.yml` for release-gate flows.
- Keep flows small and user-facing; do not duplicate module unit or integration tests.
- Prefer stable selectors once `E2E-BUNDLE-03 Selector Contract` lands.
- Do not commit credentials, account passwords, or live Supabase secrets in YAML.
- The current Android app id is `com.tempo.testtempo`.

## First Smoke

`p0-01-auth-gate.yml` clears local app state, launches the installed app, and
asserts the unauthenticated auth gate. It intentionally does not require an E2E
account or seeded sports data.

The smoke still uses stable auth copy because selector work is explicitly scoped
to the next bundle. Replace the text assertions with `testID`/accessibility id
selectors when `E2E-BUNDLE-03` adds the selector registry.

## Local Run

Prerequisites:

- Android emulator or device booted.
- Installable Android build already installed on the target.
- Maestro CLI available on `PATH`.

Useful commands:

```powershell
npm run android:emulator:start
npm run android:device:wait
npm run e2e:smoke:android
```

For a release-like APK, use the `e2e-test` EAS build profile and install the APK
on the emulator/device before running Maestro:

```powershell
npx eas-cli@latest build --platform android --profile e2e-test
npm run e2e:smoke:android
```

The `e2e-test` build profile disables Sentry sourcemap auto-upload so smoke
builds do not require release-publishing credentials.

If running against a development build instead, keep Metro running separately.
