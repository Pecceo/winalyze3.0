# Copilot instructions for this repo

Use these notes to navigate and code quickly. Keep changes aligned with existing patterns and commands below.

## Big picture

- App Expo SDK 54 / React Native 0.81, React 19, Expo Router 6. Hermes + New Architecture enabled (see `android/gradle.properties`).
- Routing is **thin**: `app/` only orchestrates navigation/layout; all UI/logic lives in `src/modules/**`. Use the root README and `docs/codex/status.md` for the current project context.
- Domains: `src/modules/{homepage,leagues,match,player,team}/...` each with screens, components, hooks, services, README per feature.

## Patterns to follow

- In `app/`: no logic/UI. Parse params, mount layouts, delegate to `src` screens. Example: `app/league/[id]/_layout.tsx` mounts `LeagueLayout` from `src/modules/leagues/detail/LeagueLayout.tsx`.
- Named exports in `src/`; avoid default exports.
- Use design tokens (colors/spacing/radius) from module constants; avoid hard-coded colors in UI. Skeleton/loading components exist per module.
- Data flow: Supabase for auth/data; data fetching via TanStack React Query v5 with persistence where needed; validation with Zod before use.
- Lists/tables: many modules use memoized rows, tokens-based StyleSheet, and `expo-image` for logos. Follow existing patterns (e.g., `src/modules/leagues/standings/components/StandingsRow.tsx`).

## Key commands

- Start app: `npm run start` (or `start-clear`, `start-tunnel`); sets `EXPO_ROUTER_APP_ROOT=app`.
- Lint/typecheck/test all: `npm run verify`. Module-scoped: `npm run module:verify -- <modulo>` (also `module:lint|typecheck|test`). CI aliases exist (see `scripts/module-runner.js`).
- Jest: `npm test`; release candidates use a documented manual smoke pass on internal store builds. Maestro under `.maestro/performance/` is performance tooling, not a release gate.
- Supabase types: `npm run supabase:types` and verify with `npm run verify:supabase-types`.

## Structure highlights

- `app/_layout.tsx` sets bottom tabs; thin routes under `app/homepage/*`, `app/league/[id]/*`, `app/match/*`, etc.
- `src/core`, `src/shared`, `src/app-lib` host cross-cutting utilities, tokens, and shared UI.
- Each module README documents contracts (e.g., `src/modules/leagues/performance/README.md`, `.../standings/README.md`). Read before changing hooks/services.

## Conventions & gotchas

- Respect thin-route contract: orchestrators import other `app` indexes, not `src` screens directly.
- Keep data models validated with Zod (look for `schemas.ts`) and typed with generated Supabase types.
- React Query: keep keys consistent; use persisted client when offline matters. Avoid ad-hoc fetches without caching.
- Tests: prefer RTL for components. No Detox/E2E release gate is active; release candidates use the documented manual smoke pass on internal store builds, while `.maestro/performance/` remains performance tooling only. Use `--runInBand` where already configured.
- Avoid adding env secrets to git; use `expo-secure-store` for sensitive data, MMKV/async-storage for non-sensitive.
- Animation: Reanimated is available; enable LayoutAnimation on Android as shown in `PerformanceTable`.

## When adding features

- Add thin `app/.../index.tsx` and wire to existing layout/shell; place UI/logic in `src/modules/<domain>/<feature>/...`.
- Update `scripts/module-runner.js` if adding a new module so `module:verify` covers lint/ts/test globs.
- Prefer existing tokenized components and shared hooks before introducing new libs. If adding deps, ensure Expo 54/RN 0.81 compatibility.

## Quick references

- Build configs: `tsconfig.module-*.json`, `eslint.config.cjs`, `jest.config.cjs`, `eas.json`.
- Auth/backend: `supabase/` schema & README; SupabaseAuth usage in `app/auth` and `src/modules` hooks.
- Error monitoring: Sentry configured via `@sentry/react-native` (see `android/sentry.properties`).

If anything here feels incomplete or unclear for your task, say what’s missing and I’ll refine it.
