# WinAlyze

WinAlyze is the Expo/React Native codebase for the football analysis product maintained in this repository.
The app combines homepage discovery flows, league and match analysis, team and player surfaces, account/auth flows, and Supabase-backed data services.

## Stack

- Expo + React Native
- TypeScript
- Expo Router with thin routes in `app/`
- TanStack Query for server-state orchestration
- Supabase for data, auth, migrations, and edge functions
- Jest, ESLint, and TypeScript for verification

## Prerequisites

- Node `>=20.19.0`
- npm
- Expo tooling for simulator/device runs
- Supabase CLI only if you need to work on the local database workspace

## Getting Started

Install dependencies:

```bash
npm install
```

Start the app:

```bash
npm run start
```

Useful variants:

- `npm run start-clear`
- `npm run android`
- `npm run ios`
- `npm run web`

## Quality Gates

Run the main repo-wide checks:

```bash
npm run lint
npm run typecheck
npm run test
npm run verify
```

Run a focused module verification pass:

```bash
npm run module:verify -- <module>
```

Examples:

```bash
npm run module:verify -- homepage-duels
npm run module:verify -- match-completed-ball-coordinates
```

## Repository Shape

- `app/`
  Thin Expo Router routes and layouts.
- `src/core/`
  Shared runtime services such as auth, config, analytics, query client, theme, and logging.
- `src/modules/`
  Feature and domain modules for homepage, leagues, matches, teams, and players.
- `src/shared/`
  Cross-module UI and helpers.
- `supabase/`
  Migrations, edge functions, and local workspace notes.
- `docs/`
  ADRs, refactor summaries, audit follow-ups, and Codex execution journals.

## Key Docs

- [Release Config Policy](docs/codex/release-config-policy.md)
- [Testing Taxonomy](docs/testing-taxonomy.md)
- [Current Critical Points](docs/Critical_points.md)
- [Codex Status Journal](docs/codex/status.md)
- [Codex Plan Journal](docs/codex/plan.md)

## Release And Environment Notes

- Tracked `.env.*` files are placeholders or policy files. Real local values stay outside shared git history.
- Release/runtime values should come from local secrets, GitHub Actions, or EAS environments.
- The supported iOS release path for this repository is Expo/EAS.
- Additional release policy details live in [docs/codex/release-config-policy.md](docs/codex/release-config-policy.md).

## Supabase Workspace

- Database migrations live in `supabase/migrations/`.
- Edge functions live in `supabase/functions/`.
- Local workflow notes live in [supabase/README.md](supabase/README.md).

## Working Conventions

- `app/` should stay thin and delegate real logic to `src/modules/**` or `src/shared/**`.
- Prefer the existing repo scripts over ad-hoc command variants so verification stays reproducible.
- Keep operational history in `docs/codex/status.md` and `docs/codex/plan.md` when executing a scoped remediation bundle.
