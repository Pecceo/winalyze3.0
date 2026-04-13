# BUNDLE-43 Module Tooling Simplification

## Findings

- the repo root still contains `34` `tsconfig.module-*.json` files
- `scripts/module-runner.js` maintains a large handwritten module registry with historical quoting/workflow quirks
- `scripts/module-alias.cjs` still exists only to preserve old alias commands
- the current tooling story is harder to reason about than the now-green repo-wide verification gates require

## Goal

Simplify the module-scoped verification/tooling topology while preserving the current ability to run focused lint/typecheck/test commands where they still provide value.

## Allowed files

- `scripts/module-runner.js`
- `scripts/module-alias.cjs`
- `tsconfig.module-*.json`
- `package.json`
- `.vscode/tasks.json`
- `docs/testing-taxonomy.md`
- `README.md`
- minimal docs/status files under `docs/codex/*`

## Forbidden files

- weakening the current lint/typecheck/test gates
- silently dropping active modules from verification
- rewriting CI strategy beyond what the simplified tooling contract requires
- feature/runtime code under `app/**` or `src/**`

## Expected outcomes

1. The supported module-verification surface is explicit and smaller than the current legacy-compatible sprawl.
2. Redundant per-module `tsconfig` and alias layers are removed or intentionally documented where they still serve a real purpose.
3. Module commands no longer depend on historical compatibility wrappers unless that compatibility is still genuinely needed.
4. Root docs explain one clear verification model instead of multiple overlapping historical ones.

## Non-goals

- removing all module-scoped verification
- changing test content or coverage thresholds
- broad repo reorganization unrelated to tooling simplification

## Validation

- inspect the resulting module command surface in `package.json` and the runner scripts
- confirm focused verification still works for the active modules that remain supported
- confirm docs/task files reference the same supported command set

## Completion rule

This bundle is complete only when the module verification story is materially simpler to maintain and understand, without regressing the currently green verification gates.
