# Codex Status

## 2026-04-03 - BUNDLE-25 Release Config Second Wave

- Status: completed
- AUD-0002: closed. Tracked `.env.*` files no longer contain concrete runtime values, and the repo now documents what stays tracked versus local-only or CI/EAS-managed.
- AUD-0017: closed. The main Android manifest no longer requests legacy broad storage permissions, and `app.json` now blocks `android.permission.RECORD_AUDIO` at the Expo config layer.
- AUD-0018: closed. The repo now commits `eas.json` and documents Expo/EAS as the single supported iOS release path, with owner-managed Expo/Apple dependencies recorded explicitly.
- Validation:
  - Inspected tracked `.env*` files and `.gitignore`
  - Inspected `android/app/src/main/AndroidManifest.xml`
  - Ran `npx expo config --json`
