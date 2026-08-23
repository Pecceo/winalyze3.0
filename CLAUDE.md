# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

WinAlyze is an Expo/React Native (TypeScript) football-analysis app: homepage discovery, league/match analysis, team/player surfaces, account/auth flows, backed by Supabase (data, auth, migrations, edge functions).

## Commands

Install and run:

```bash
npm install
npm run start          # expo start
npm run start-clear    # expo start --clear
npm run android
npm run ios
npm run web
```

Quality gates (run before considering work done):

```bash
npm run lint
npm run typecheck
npm run test
npm run verify          # lint + typecheck + test
npm run verify:ci        # CI-equivalent script
npm run verify:ci:strict
```

Single test / focused run:

```bash
npx jest --config jest.config.cjs --runInBand <path-or-pattern>
npm run test:watch
```

Focused **module** verification (preferred over ad-hoc scoping — see Architecture below):

```bash
npm run module:list                       # list supported module names
npm run module:lint -- <module>
npm run module:typecheck -- <module>
npm run module:test -- <module>
npm run module:verify -- <module>         # all three
# e.g. npm run module:verify -- homepage-duels
# e.g. npm run module:verify -- match-completed-ball-coordinates
```

Module configs (eslint/typecheck/jest scoping) live in [scripts/module-runner.js](scripts/module-runner.js). Root `tsconfig.module-*.json` files are kept only for the modules that GitHub workflows still reference directly — don't add new ones; extend `module-runner.js` instead.

Supabase:

```bash
npm run supabase:types          # regenerate types from DB schema
npm run verify:supabase-types   # check generated types are up to date
```

E2E (Maestro, Android):

```bash
npm run e2e:smoke:android
npm run e2e:p0:android
```

Detox is legacy/retired — do not reintroduce Detox config or `.e2e.test.js` files.

## Architecture

**Layered structure with enforced boundaries** (via `eslint-plugin-boundaries`, see [.eslintrc.cjs](.eslintrc.cjs)):

- `app/` — Expo Router routes/layouts only. Must stay **thin**; real logic belongs in `src/modules/**` or `src/shared/**`.
- `src/core/` — shared runtime services: `auth/` (Supabase auth provider, biometrics), `supabase/` (client, types), `config/env.ts`, `analytics/`, `flags/`, `logger/`, `theme/`, `queryClient.ts`. Core must not depend on `feature` or `domain`.
- `src/shared/` — cross-module UI/helpers (`components`, `ui`, `list`, `markets`, `datetime`, `i18n`, `theme`, `utils`). Shared must not depend on `feature` or `domain`.
- `src/modules/` — feature/domain code, organized by area: `homepage/` (feature layer: `home`, `today`, `duels`, `price`, `account`, `winai`), and domain modules `leagues/`, `match/`, `team/`, `player/`, `auth/`. Domain modules must not depend on `feature` (homepage).
- Each module exposes a public API via `index.ts` barrel; **importing another module's internals directly is disallowed** by lint rules (`no-restricted-imports`) — go through the barrel or through `shared`/`core`.
- Deep relative imports (`../../**` and deeper) are also disallowed outside tests; use the `@/` alias or public APIs.
- TanStack Query drives server-state; Supabase is the backend (Postgres + auth + edge functions in `supabase/functions/`, migrations in `supabase/migrations/`).

**Per-module overrides**: several modules (e.g. `homepage/duels`, `leagues/performance`, `leagues/quotes`, `leagues/statistics`) have stricter lint overrides (no inline styles/color literals/`any`) and/or their own `no-restricted-imports` scoping — check [.eslintrc.cjs](.eslintrc.cjs) `overrides` before assuming repo-wide defaults apply uniformly.

## Testing conventions

(Full detail in [docs/testing-taxonomy.md](docs/testing-taxonomy.md).)

- Tests are module-first and colocated: put new tests under `src/modules/<area>/<feature>/__tests__/`. Avoid testing thin `app/**` route wrappers unless explicitly required.
- Naming: `.test.ts(x)` is the default. Use `.int.test.ts(x)` for broader multi-collaborator tests within a module. Use `.spec.ts(x)` only when extending a module that already predominantly uses that suffix.
- Legacy `tests/` folders (e.g. `team/overview`, `team/matches`, `team/roster`) and nested `__tests__/unit/` layouts remain supported — don't mass-rename during routine work.
- If a module's Jest files become non-runnable for reasons outside the active task, record a `testExemption` rationale in `scripts/module-runner.js` rather than silently skipping coverage.
- `JEST_COVERAGE_SCOPE=<module-path>` and `JEST_COVERAGE_PROFILE=full-ci` are reserved env vars used by module-runner/CI; don't repurpose them.

## Release/env notes

- Tracked `.env.*` files are placeholders/policy files only — real secrets stay outside git history (local secrets, GitHub Actions, or EAS environments).
- iOS release path is Expo/EAS.
- Release policy details: [docs/codex/release-config-policy.md](docs/codex/release-config-policy.md); readiness checklist: [docs/codex/release-readiness-checklist.md](docs/codex/release-readiness-checklist.md).
- Operational history for scoped remediation work is tracked in `docs/codex/status.md` and `docs/codex/plan.md` — keep these updated when executing a scoped bundle.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:

- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
