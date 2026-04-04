---
name: release-hardening
description: Fix Android/Expo release-hardening issues such as signing, deep-link scheme alignment, and risky manifest permissions.
---

# Use when

The active findings involve:

- Android release signing
- Expo/Android deep-link scheme mismatch
- Android manifest permission hardening
- release build verification

# Primary targets

- `android/app/build.gradle`
- `android/app/src/main/AndroidManifest.xml`
- debug-only manifests when needed
- `app.json`
- CI/build validation scripts only if the active bundle explicitly allows them

# Rules

- Prefer production-safe release config.
- Keep secrets external; never hardcode sensitive release values.
- Remove risky permissions from the main release manifest when the finding requires it.
- Do not touch unrelated app flows or feature code.
