# Release Configuration Policy

## Scope

This policy covers tracked environment files, release-facing Android permissions, and the only supported iOS release strategy for this repository.

## Environment Policy

- `.env.example` is the only tracked env file that may contain placeholder assignments.
- `.env.development`, `.env.staging`, and `.env.production` stay in git only as comment-only guidance and must not contain concrete environment values.
- `.env.local` and `.env*.local` are local-only and remain gitignored.
- Real staging and production values must be injected by GitHub Actions or EAS environment/secrets, not committed back into the repository.
- `EXPO_PUBLIC_*` values are runtime-public once bundled into the client app, but concrete release values still stay out of tracked files to avoid accidental leakage and configuration drift.
- Secrets and owner-managed credentials such as `SUPABASE_SERVICE_KEY`, Apple credentials, keystores, `.p8`, `.p12`, and similar signing material must never be committed.

## Android Permission Policy

- The main manifest should contain only permissions required for shipped app behavior.
- `READ_EXTERNAL_STORAGE` and `WRITE_EXTERNAL_STORAGE` must not be reintroduced unless a release requirement is documented first.
- `app.json` currently blocks `android.permission.RECORD_AUDIO` at the Expo config layer to avoid widening the release permission surface without a documented feature need.
- If a future release genuinely needs broader storage access, document the reason in repo docs before adding the permission back.

## Supported iOS Release Path

- This repository supports exactly one iOS release strategy: Expo managed workflow plus EAS Build, using the committed `eas.json`.
- There is no committed `ios/` native project in this repo, so a native/Xcode-only release process is not considered supported or reproducible here.
- `production` is the release build profile for App Store / TestFlight delivery.

## iOS Release Procedure

1. Ensure the release owner has Expo account access for this project.
2. Ensure Apple Developer / App Store Connect credentials are available to EAS under the release owner's control.
3. Provide runtime env values through EAS environment variables/secrets rather than tracked `.env.*` files.
4. Build the release binary with `npx eas build --platform ios --profile production`.
5. After a successful build, submit with `npx eas submit --platform ios --latest`.

## External Dependencies Recorded For AUD-0018

- Expo account/project access is owner-managed and cannot be committed into the repo.
- Apple Developer and App Store Connect credentials remain external to the repo by design.
- If these owner-managed dependencies are unavailable, the EAS iOS release path is blocked; no second release path should be improvised in this repository.
