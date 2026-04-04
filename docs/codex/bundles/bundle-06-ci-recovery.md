# BUNDLE-06 CI Recovery

## Findings

- AUD-0010
- AUD-0011

## Goal

Restore CI workflow reliability by aligning affected workflows with the current repo test/module strategy and by removing or correctly wiring unsupported custom Jest reporter usage.

## Allowed files

- `.github/workflows/**/*.yml`
- `package.json`
- `package-lock.json`
- `scripts/module-runner.js`
- `scripts/module-alias.cjs`
- `scripts/verify-ci.cjs`
- `scripts/verify-ci-strict.cjs`
- `jest.config.cjs`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- `src/modules/**`
- `app/**`
- `android/**`
- `supabase/**`
- legal/auth screens
- homepage/leagues/match feature code
- native build configuration outside CI workflow references
- any reintroduction of E2E/Detox
- broad test-architecture cleanup unrelated to AUD-0010 and AUD-0011
- AUD-0012 / taxonomy / coverage redesign unless strictly required for a touched workflow to become valid

## Expected outcomes

1. Every touched CI workflow references npm scripts or commands that actually exist.
2. Legacy workflow calls that still use nonexistent scripts are aligned to the current module strategy.
3. Every touched workflow either:
   - uses only installed/supported Jest reporters, or
   - has unsupported custom reporter flags removed consistently.
4. CI jobs no longer fail immediately due to missing script or missing `jest-junit` dependency in the targeted workflow set.
5. No product/runtime code is changed.

## Non-goals

- full CI redesign
- coverage strategy redesign
- taxonomy cleanup across all test folders
- adding new product tests unrelated to this bundle
- reintroducing legacy E2E
- solving unrelated repo-wide typecheck failures outside CI workflow wiring

## Validation

- inspect all touched workflow commands end-to-end
- verify every npm script referenced by the touched workflows exists in `package.json`
- verify `jest-junit` is either installed and resolvable or no longer referenced by the touched workflows
- run the smallest local smoke command set matching the updated workflows
- record exactly which workflows were repaired
- update `docs/codex/status.md`

## Completion rule

This bundle is complete only when the targeted workflow set is internally consistent:

- no missing npm scripts remain in the touched workflows
- no unsupported custom reporter remains in the touched workflows
- validation notes clearly show which commands now resolve
