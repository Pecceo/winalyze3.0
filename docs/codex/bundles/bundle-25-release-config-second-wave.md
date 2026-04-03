# BUNDLE-25 Release Config Second Wave

## Findings

- AUD-0002
- AUD-0017
- AUD-0018

## Goal

Close the remaining release-configuration gaps around tracked runtime env policy, Android storage permissions, and reproducible iOS release strategy without inventing secrets, credentials, or external infrastructure that does not exist.

## Allowed files

- `.env.example`
- `.env.development`
- `.env.staging`
- `.env.production`
- `.gitignore`
- `android/app/src/main/AndroidManifest.xml`
- `app.json`
- `eas.json`
- `README.md`
- release/process docs under `docs/**` if directly needed
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- feature modules under `src/modules/**`
- auth/provider business logic
- Supabase SQL or Edge Functions
- CI workflow redesign unrelated to validating this bundle
- committing real secrets, keystores, Apple credentials, or production-only values
- inventing an iOS release pipeline that the repo or release owner cannot actually support

## Expected outcomes

1. The repo has an explicit env policy for what may remain tracked vs local-only / CI-only.
2. Runtime `.env.*` files no longer expose concrete release values unless a tracked public-only exception is deliberately justified and documented.
3. The main Android manifest no longer requests broad legacy storage permissions unless a real release requirement is documented and unavoidable.
4. The repository exposes exactly one reproducible iOS release path:
   - either an `eas.json`-based flow committed in repo,
   - or a clearly documented native/external release procedure owned by the team.
5. Any remaining external dependency for AUD-0018 is recorded explicitly instead of being implied or guessed.

## Non-goals

- rotating or provisioning production secrets
- introducing a full mobile release pipeline redesign
- committing a native `ios/` project unless that is the chosen release path for AUD-0018
- changing product/runtime behavior outside configuration and release docs

## Validation

- inspect tracked `.env*` files and `.gitignore` after the change
- inspect the resulting main manifest permission set
- run the smallest config verification possible (`npx expo config --json` if relevant)
- verify the repo now documents one reproducible iOS release path
- update `docs/codex/status.md`

## Completion rule

- AUD-0002 is closed only when tracked env policy is explicit repo-side.
- AUD-0017 is closed only when the release manifest permission surface is minimized or a real blocker is documented.
- AUD-0018 is closed only when one reproducible iOS release strategy is formalized in repo docs/config; otherwise it must remain explicitly open with the owner-side blocker recorded.
