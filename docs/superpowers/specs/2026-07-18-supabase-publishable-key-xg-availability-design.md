# Supabase Publishable Key and xG Availability Design

**Date:** 2026-07-18
**Status:** Approved in conversation and reviewed against the backend handoff
**Repository:** `C:\winalyze`

## Objective

Complete the frontend migration from the legacy Supabase `anon` key to the modern Publishable Key and make missing xG data explicit without blocking the rest of the team-statistics experience.

The change must preserve the current Supabase authorization model: public keys identify the application component, user JWTs authenticate users, and Postgres RLS remains the data-authorization boundary.

## Confirmed Context

- The current resolved Expo configuration contains the active modern Publishable Key and does not contain the legacy `anon` key.
- The repository still accepts `EXPO_PUBLIC_SUPABASE_ANON_KEY`; the Supabase client prefers it when both variables exist.
- `team_xg_stats` is queried by the shipped team-statistics flow.
- The production table currently contains rows, has RLS enabled and `SELECT` grants for public roles, but has no policy; public Data API requests therefore return an empty array.
- Missing optional rows are currently folded into `[]`, while `StatsTable` removes non-numeric xG rows entirely. The user cannot tell that the metric source is unavailable.
- The `delete-account` self-authorization invariant is valid and does not require a security fix.

## Scope

### 1. Publishable-Key-Only Runtime Contract

The mobile runtime will require exactly these Supabase variables:

- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

`EXPO_PUBLIC_SUPABASE_ANON_KEY` will be removed from:

- the Expo public-runtime environment allowlist;
- runtime environment validation and bootstrap;
- Supabase client initialization;
- focused unit tests;
- active E2E contract scripts and documentation that still permit a fallback.

The delete-account request will continue to send the Publishable Key in `apikey` and the user access token in `Authorization`.

Runtime initialization must fail explicitly when the Publishable Key is absent, even if a legacy anon value is present.

### 2. Hardcoded Public-Key Hygiene

Executable scripts and maintained documentation will not contain a concrete project Publishable Key. Existing concrete values will be replaced with environment lookups or unmistakable placeholders.

The concrete values currently present in these tracked files are in scope and will be removed:

- `scripts/e2e-create-small-seed.cjs`;
- `docs/codex/e2e-data-account-contract.md`;
- `docs/codex/bundles/bundle-20-auth-deploy-readiness.md`.

This is repository hygiene and rotation safety, not secret-leak remediation: Publishable Keys are designed to be recoverable from public clients.

Historical prose may continue to name the legacy variable when explaining the migration, but no tracked file may retain a concrete project key value and the legacy variable must not remain an accepted runtime input.

### 3. Typed Optional-Source Contract

The optional query helper will stop returning a bare row array. It will return a typed result:

```ts
type OptionalSourceStatus = 'available' | 'empty' | 'error';

type OptionalRowsResult = {
  rows: TeamStatsRawRow[];
  status: OptionalSourceStatus;
};
```

Status semantics:

- `available`: the query completed and at least one valid, scoped row exists;
- `empty`: the query completed without an error but produced no valid, scoped rows;
- `error`: Supabase returned an error or the query threw.

`getTeamStats` will expose the xG source status together with the merged statistics:

```ts
type TeamStatsResult = {
  stats: TeamStatsRow | null;
  optionalSources: {
    xg: OptionalSourceStatus;
  };
};
```

The match-flow helper may use the same internal typed result, but only xG availability becomes part of the public result because it has a user-visible contract in this bundle.

The existing semantics of invalid base input, missing base rows, and base-query failure will not be redesigned in this change. This keeps the bundle focused on the validated xG omission rather than broadening it into a full statistics-service rewrite.

### 4. User Experience

The team-statistics screen remains usable when xG is unavailable.

- Base, shot, discipline, defense, match-flow, and heatmap data continue to render normally.
- `StatsTable` receives the xG source status explicitly; it does not infer infrastructure state from nullable metric values.
- When the xG status is `empty` or `error`, the advanced-statistics area shows a compact neutral message: **“Metriche xG non disponibili per questa selezione.”**
- The message is localized in every language already supported by the module.
- No full-screen error and no xG-specific retry button are shown. A retry cannot repair a missing RLS policy and should not disrupt otherwise valid data.
- When xG is `available`, the notice is absent and existing xG/xGOT rows render unchanged.

The UI uses the same copy for `empty` and `error`; logs and analytics retain the technical distinction.

### 5. Observability

Optional-source failures remain structured and non-fatal.

- Supabase errors retain the existing warning log with table, code, and message.
- Empty optional results emit a bounded analytics/log signal with the table and active filter/scope, without user identifiers or raw row data.
- The public `empty` versus `error` status makes the result testable and prevents a silent fallback.

## Data Flow

1. Expo resolves the URL and Publishable Key from environment configuration.
2. The Supabase client initializes only with the Publishable Key.
3. `getTeamStats` loads the required base statistics and optional match-flow/xG sources.
4. Each optional source returns rows plus an explicit status.
5. The service merges available rows and returns the merged statistics plus `optionalSources.xg`.
6. `useTeamStatistics` exposes both values to the screen.
7. `StatsTable` renders numeric rows and, when needed, the localized xG-unavailable notice.

## Error Handling

- Missing Publishable Key: fail during environment bootstrap with a message naming `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Optional xG query error: retain other statistics, return `xg: 'error'`, log the Supabase error, and show the neutral availability notice.
- Optional xG query succeeds with no usable rows: retain other statistics, return `xg: 'empty'`, emit bounded observability, and show the same notice.
- Optional xG data exists: return `xg: 'available'` and render existing metrics.
- Account deletion: preserve the current authenticated request and local sign-out behavior.

## Testing Strategy

Implementation follows red-green-refactor.

### Environment and client

- Add a failing test proving that legacy-anon-only configuration is rejected.
- Add or update a test proving that Publishable-Key configuration initializes the client.
- Assert that the Publishable Key is the only Supabase API key forwarded into Expo public runtime configuration.

### Statistics service

- Add a failing test for populated xG rows producing `available`.
- Add a failing test for a successful empty xG query producing `empty` while base statistics remain present.
- Add a failing test for an xG query error producing `error` while base statistics remain present.
- Preserve aggregation, filtering, and derived-stat behavior.

### Hook and UI

- Update hook tests for the typed service result.
- Add a failing component test proving that `empty` and `error` show the localized availability notice.
- Add a failing component test proving that `available` hides the notice and renders xG values.
- Preserve existing screen, rank, heatmap, and account-deletion tests.

### Repository checks

- Search tracked runtime code to prove `EXPO_PUBLIC_SUPABASE_ANON_KEY` is no longer accepted.
- Search maintained scripts/docs to prove the concrete project Publishable Key no longer appears.
- Run focused module verification, then repository lint, typecheck, and tests in proportion to the final diff.
- Resolve Expo public config and verify Publishable Key present / legacy anon absent without printing either value.

## Non-Goals

- Do not create or apply a `team_xg_stats` RLS policy. Public-read intent and database migration ownership belong to the backend team.
- Do not disable the active legacy anon key. That requires rollout/adoption evidence and explicit operational approval.
- Do not change RPC grants, RLS policies, views, or production data.
- Do not change the delete-account authorization model or perform a real account deletion.
- Do not redesign every fail-soft path in the statistics module.
- Do not introduce a new visual component system or unrelated UI refactor.

## Release and Rollback

The source change is compatible with environments already configured with the Publishable Key. Builds that still provide only the legacy anon variable will fail fast and must not be released.

Rollback is a source rollback of this bundle; production key state and database state remain unchanged. The backend must keep the legacy key active until old installed builds are retired or force-updated according to the handoff criteria.

## Acceptance Criteria

1. A new local Expo configuration resolves a modern Publishable Key and no legacy anon key.
2. Runtime and active E2E paths do not accept `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
3. No concrete project Publishable Key remains in any tracked file; explicit placeholders remain allowed.
4. Missing or failing xG data never hides the rest of the statistics screen.
5. Missing or failing xG data produces a localized, user-visible availability message.
6. Available xG data renders exactly as before.
7. Tests distinguish `available`, `empty`, and `error` outcomes.
8. No database, key-status, RPC, or Edge Function mutation is performed.
