# Supabase Publishable Key and xG Availability Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax (`- [ ]`) for tracking.

**Goal:** Require the Supabase publishable key throughout the Expo frontend, remove tracked concrete key values and legacy key fallbacks, and expose `team_xg_stats` unavailability as a typed, localized partial-success state without changing the database.

**Architecture:** Keep Supabase bootstrap fail-fast and publishable-only. Change the team-statistics service boundary from a nullable row to a result envelope containing the existing aggregate plus optional-source status. The hook unwraps the aggregate for existing consumers and forwards xG status to `StatsTable`, which renders the rest of the page normally and adds a neutral notice when xG is empty or errored.

**Tech Stack:** Expo/React Native, TypeScript, Supabase JS, TanStack Query, Zod, Jest, React Native Testing Library, JSON i18n catalogs.

## Global Constraints

- Do not add, remove, rotate, revoke, or expose any Supabase key value.
- Do not change RLS policies, grants, RPCs, views, Edge Functions, or production data.
- Do not disable the legacy Supabase `anon` key; backend rollout owns that decision.
- Preserve the `delete-account` contract: user JWT in `Authorization: Bearer`, publishable key in `apikey` through the initialized client.
- Keep the existing base-statistics error behavior. Graceful degradation applies only to optional xG data.
- Treat `empty` and `error` as distinct service states even though both use the same neutral UI copy.
- Keep `docs/codex/status.md` and `docs/codex/plan.md` append-only.

---

### Task 1: Enforce a publishable-only runtime contract

**Files:**

- Create: `src/core/config/__tests__/app.config.test.ts`
- Modify: `app.config.js`
- Modify: `src/core/config/env.ts`
- Modify: `src/core/config/__tests__/env.test.ts`
- Modify: `src/core/supabase/client.ts`
- Modify: `src/core/supabase/__tests__/client.test.ts`

- [ ] **Step 1: Write failing app-config coverage**

Create `src/core/config/__tests__/app.config.test.ts`. Load `app.config.js` with both variables present and assert that only the publishable key is forwarded into `extra`:

```ts
describe('app.config public Supabase environment', () => {
  const previousPublishable = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const previousAnon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    if (previousPublishable === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = previousPublishable;
    if (previousAnon === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = previousAnon;
    jest.resetModules();
  });

  it('forwards the publishable key and ignores the legacy anon variable', () => {
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_key';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'legacy-anon-value';
    const buildConfig = jest.requireActual('../../../../app.config.js') as (input: {
      config: { extra: Record<string, unknown> };
    }) => { extra: Record<string, unknown> };

    const result = buildConfig({ config: { extra: {} } });

    expect(result.extra.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY).toBe('sb_publishable_key');
    expect(result.extra).not.toHaveProperty('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  });
});
```

- [ ] **Step 2: Change env tests to specify the new contract**

In `src/core/config/__tests__/env.test.ts`, replace legacy/fallback expectations with these cases:

```ts
it('accepts a valid Supabase publishable configuration', () => {
  const result = validateEnv({
    EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_key',
  });
  expect(result.ok).toBe(true);
});

it('rejects a legacy-anon-only configuration', () => {
  const result = validateEnv({
    EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon-value',
  });
  expect(result.ok).toBe(false);
});

it('names the required publishable variable in bootstrap errors', () => {
  expect(() => bootstrapEnv()).toThrow(/EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
});
```

Retain tests for URL validation, optional observability keys, Expo `extra`, manifest fallback, and bootstrap caching, updating their fixtures to use `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

- [ ] **Step 3: Change client tests to specify the new contract**

In `src/core/supabase/__tests__/client.test.ts`, assert that `createClient` receives the publishable value and remove the test that describes it as a fallback. Add a legacy-only failure case:

```ts
expect(createClient).toHaveBeenCalledWith(
  'https://example.supabase.co',
  'sb_publishable_key',
  expect.any(Object),
);

it('does not initialize from the legacy anon variable', () => {
  mockRuntimeEnv({
    EXPO_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    EXPO_PUBLIC_SUPABASE_ANON_KEY: 'legacy-anon-value',
  });
  expect(() => initSupabaseClient()).toThrow(/EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
});
```

- [ ] **Step 4: Run the focused tests and confirm RED**

Run:

```powershell
npx jest src/core/config/__tests__/app.config.test.ts src/core/config/__tests__/env.test.ts src/core/supabase/__tests__/client.test.ts --runInBand
```

Expected: tests fail because app config still forwards `EXPO_PUBLIC_SUPABASE_ANON_KEY`, env validation accepts it, and the client prefers it.

- [ ] **Step 5: Implement the publishable-only contract**

In `app.config.js`, remove `EXPO_PUBLIC_SUPABASE_ANON_KEY` from `PUBLIC_RUNTIME_ENV_KEYS`.

In `src/core/config/env.ts`:

- remove `EXPO_PUBLIC_SUPABASE_ANON_KEY` from `envSchema`, `RUNTIME_ENV_KEYS`, and `validateEnv`;
- make `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1)` required;
- remove the Zod refinement that accepts either key.

The Supabase portion of the schema must be exactly:

```ts
EXPO_PUBLIC_SUPABASE_URL: z.string().url(),
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
```

In `src/core/supabase/client.ts`, remove the nullable key selection, remove `EnvBootstrapError` from the import, and pass the required key directly as the second `createClient` argument:

```ts
const env = bootstrapEnv();
return createClient<Database>(
  env.EXPO_PUBLIC_SUPABASE_URL,
  env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  {
```

Keep the existing options object as the third argument, closing the call exactly as it is today.

Preserve the existing auth storage, refresh, persistence, lock, schema, client-info, and realtime options unchanged.

- [ ] **Step 6: Run the focused tests and confirm GREEN**

Run:

```powershell
npx jest src/core/config/__tests__/app.config.test.ts src/core/config/__tests__/env.test.ts src/core/supabase/__tests__/client.test.ts --runInBand
```

Expected: all three suites pass.

- [ ] **Step 7: Commit Task 1**

```powershell
git add app.config.js src/core/config/env.ts src/core/config/__tests__/app.config.test.ts src/core/config/__tests__/env.test.ts src/core/supabase/client.ts src/core/supabase/__tests__/client.test.ts
git commit -m "fix: require Supabase publishable key"
```

---

### Task 2: Remove active legacy fallbacks and tracked concrete key values

**Files:**

- Create: `scripts/__tests__/supabase-public-key-contract.test.js`
- Modify: `scripts/e2e-contract-check.cjs`
- Modify: `scripts/e2e-create-small-seed.cjs`
- Modify: `docs/codex/e2e-data-account-contract.md`
- Modify: `docs/codex/bundles/bundle-20-auth-deploy-readiness.md`

- [ ] **Step 1: Write a failing repository-contract test**

Create `scripts/__tests__/supabase-public-key-contract.test.js` using `node:child_process` and `node:fs`:

```js
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

const root = resolve(__dirname, '../..');
const filesThatMustNotContainConcreteKeys = [
  'scripts/e2e-create-small-seed.cjs',
  'docs/codex/e2e-data-account-contract.md',
  'docs/codex/bundles/bundle-20-auth-deploy-readiness.md',
];

test('the E2E checker documents only the publishable variable', () => {
  const output = execFileSync(process.execPath, ['scripts/e2e-contract-check.cjs', '--help'], {
    cwd: root,
    encoding: 'utf8',
  });
  expect(output).toContain('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  expect(output).not.toContain('EXPO_PUBLIC_SUPABASE_ANON_KEY');
});

test.each(filesThatMustNotContainConcreteKeys)(
  '%s contains no concrete publishable key',
  (file) => {
    const source = readFileSync(resolve(root, file), 'utf8');
    expect(source).not.toMatch(/sb_publishable_(?!key\b|\.\.\.)[A-Za-z0-9_-]{20,}/);
  },
);
```

- [ ] **Step 2: Run the repository-contract test and confirm RED**

Run:

```powershell
npx jest scripts/__tests__/supabase-public-key-contract.test.js --runInBand
```

Expected: the help assertion and all concrete-key assertions fail against the current tracked files.

- [ ] **Step 3: Make E2E tooling publishable-only**

In `scripts/e2e-contract-check.cjs`:

- make `getSupabaseKey()` return only `process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
- update `--help` and missing-variable errors to name only `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
- keep using the value at runtime without printing it.

The selector becomes:

```js
function getSupabaseKey() {
  return process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
}
```

- [ ] **Step 4: Remove concrete key material from scripts and docs**

In `scripts/e2e-create-small-seed.cjs`, delete the `PUBLISHABLE_KEY` constant and do not emit a key value into generated PowerShell. Replace the generated instruction with:

```text
Publishable key: configure EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY outside git.
```

In `docs/codex/e2e-data-account-contract.md`:

- replace the concrete value with `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<set-outside-git>`;
- remove the statement that permits `EXPO_PUBLIC_SUPABASE_ANON_KEY`;
- state that the publishable variable is the only supported frontend/E2E contract.

In `docs/codex/bundles/bundle-20-auth-deploy-readiness.md`, replace the concrete value with the literal redacted example `<set-outside-git>` and retain any historical explanation needed to understand the completed bundle.

- [ ] **Step 5: Confirm GREEN and exercise dry-run parsing**

Run:

```powershell
npx jest scripts/__tests__/supabase-public-key-contract.test.js --runInBand
node scripts/e2e-contract-check.cjs --dry-run
```

Expected: Jest passes; dry-run completes without requiring or revealing a real key.

- [ ] **Step 6: Commit Task 2**

```powershell
git add scripts/__tests__/supabase-public-key-contract.test.js scripts/e2e-contract-check.cjs scripts/e2e-create-small-seed.cjs docs/codex/e2e-data-account-contract.md docs/codex/bundles/bundle-20-auth-deploy-readiness.md
git commit -m "chore: remove legacy Supabase key fallbacks"
```

---

### Task 3: Return typed xG optional-source availability

**Files:**

- Modify: `src/modules/team/statistics/services/schemas.ts`
- Modify: `src/modules/team/statistics/__tests__/getTeamStats.spec.ts`
- Modify: `src/modules/team/statistics/services/getTeamStats.ts`

- [ ] **Step 1: Define the service contract in schemas**

Add these exported types after `TeamStatsRow`:

```ts
export type OptionalSourceStatus = 'available' | 'empty' | 'error';

export type TeamStatsResult = {
  stats: TeamStatsRow | null;
  optionalSources: {
    xg: OptionalSourceStatus;
  };
};
```

- [ ] **Step 2: Refactor the Supabase mock to support table-specific responses**

In `src/modules/team/statistics/__tests__/getTeamStats.spec.ts`, change `createMockClient` to accept a response map keyed by table name. The helper must construct a fresh thenable query for each table while retaining the current call tracking:

```ts
type QueryResponse = { data: unknown[] | null; error: null | { code?: string; message?: string } };

type QueryMock = {
  select: jest.Mock<QueryMock, []>;
  eq: jest.Mock<QueryMock, [string, number | string]>;
  in: jest.Mock<QueryMock, [string, number[]]>;
  then: (
    resolve: (value: QueryResponse) => unknown,
    reject?: (reason: unknown) => unknown,
  ) => Promise<unknown>;
};

function createMockClient(responses: Record<string, QueryResponse>) {
  const state: MockState = { eqCalls: [], inCalls: [] };
  const createQuery = (response: QueryResponse): QueryMock => {
    const query: QueryMock = {
      select: jest.fn(() => query),
      eq: jest.fn((column: string, value: number | string) => {
        state.eqCalls.push([column, value]);
        return query;
      }),
      in: jest.fn((column: string, values: number[]) => {
        state.inCalls.push([column, values]);
        return query;
      }),
      then: (resolve: (value: QueryResponse) => unknown, reject?: (reason: unknown) => unknown) =>
        Promise.resolve(response).then(resolve, reject),
    };
    return query;
  };
  const from = jest.fn((table: string) =>
    createQuery(responses[table] ?? { data: [], error: null }),
  );
  return { client: { from } as unknown, from, state };
}
```

Retain `eqCalls` and `inCalls`, and create a new thenable query per `from(table)` so base, flow, and xG calls do not share data.

- [ ] **Step 3: Update existing assertions and add RED status cases**

Wrap current base fixtures under the corresponding base table and update successful assertions to read `res.stats`. Add all three xG cases:

```ts
it('reports available when xG rows are returned', async () => {
  const { client } = createMockClient({
    team_general_stats: {
      data: [{ team_id: 1, league_id: 10, season_id: 2024, matches_played: 2, avg_possession: 50 }],
      error: null,
    },
    team_xg_stats: { data: [{ team_id: 1, venue: 'all', avg_xg_for: 1.4 }], error: null },
  });
  const result = await getTeamStats('1', 'all', undefined, undefined, client as never);
  expect(result.optionalSources.xg).toBe('available');
  expect(result.stats?.avg_xg_for).toBe(1.4);
});

it('reports empty when the xG query succeeds without rows', async () => {
  const { client } = createMockClient({
    team_general_stats: {
      data: [{ team_id: 1, matches_played: 1, avg_possession: 50 }],
      error: null,
    },
    team_xg_stats: { data: [], error: null },
  });
  const result = await getTeamStats('1', 'all', undefined, undefined, client as never);
  expect(result.optionalSources.xg).toBe('empty');
  expect(result.stats).not.toBeNull();
});

it('reports error while preserving base stats when the xG query fails', async () => {
  const { client } = createMockClient({
    team_general_stats: {
      data: [{ team_id: 1, matches_played: 1, avg_possession: 50 }],
      error: null,
    },
    team_xg_stats: { data: null, error: { code: '42501', message: 'permission denied' } },
  });
  const result = await getTeamStats('1', 'all', undefined, undefined, client as never);
  expect(result.optionalSources.xg).toBe('error');
  expect(result.stats?.avg_possession).toBe(50);
});
```

Update the invalid-filter expectation to:

```ts
expect(res).toEqual({ stats: null, optionalSources: { xg: 'error' } });
```

- [ ] **Step 4: Run service tests and confirm RED**

Run:

```powershell
npx jest src/modules/team/statistics/__tests__/getTeamStats.spec.ts --runInBand
```

Expected: failures because `getTeamStats` still returns `TeamStatsRow | null` and optional fetches discard status.

- [ ] **Step 5: Implement the optional-row result**

Import `OptionalSourceStatus` and `TeamStatsResult`. Add this internal result type:

```ts
type OptionalRowsResult = {
  rows: TeamStatsRawRow[];
  status: OptionalSourceStatus;
};
```

Change `fetchOptionalRows` to return:

- `{ rows: normalizedRows, status: 'available' }` when at least one valid row remains;
- `{ rows: [], status: 'empty' }` when the query succeeds but has no valid rows;
- `{ rows: [], status: 'error' }` for a Supabase error or caught exception.

Preserve the current warning telemetry for errors. Add a distinct empty signal that carries table/filter metadata but no rows or key values:

```ts
logger.info('team.statistics', 'getTeamStats:optional-query-empty', { table, filter });
track('Team.Stats.Fetch.Optional.Empty' as EventName, { table, filter });
```

- [ ] **Step 6: Return the result envelope without changing base failure semantics**

Change the signature to `Promise<TeamStatsResult>`. For invalid input, missing client, base-query errors, validation errors, and caught exceptions, return:

```ts
{ stats: null, optionalSources: { xg: 'error' } }
```

For a valid base query with no rows, preserve the existing successful-empty telemetry and return:

```ts
{ stats: null, optionalSources: { xg: 'empty' } }
```

For successful aggregation, unwrap `flowResult.rows` and `xgResult.rows`, then return:

```ts
{
  stats: normalized,
  optionalSources: { xg: xgResult.status },
}
```

In `getLeagueTeamStatistics`, which also calls `fetchOptionalRows`, use `.rows` for both optional results and keep its public return type unchanged.

- [ ] **Step 7: Run service tests and confirm GREEN**

Run:

```powershell
npx jest src/modules/team/statistics/__tests__/getTeamStats.spec.ts --runInBand
```

Expected: aggregation, scope filtering, invalid input, and all xG availability tests pass.

- [ ] **Step 8: Commit Task 3**

```powershell
git add src/modules/team/statistics/services/schemas.ts src/modules/team/statistics/services/getTeamStats.ts src/modules/team/statistics/__tests__/getTeamStats.spec.ts
git commit -m "refactor: expose team xg availability"
```

---

### Task 4: Surface the localized xG partial-success state

**Files:**

- Modify: `src/modules/team/statistics/hooks/useTeamStatistics.ts`
- Modify: `src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx`
- Modify: `src/modules/team/statistics/components/StatsTable.tsx`
- Modify: `src/modules/team/statistics/__tests__/StatsTable.spec.tsx`
- Modify: `src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx`
- Modify: `src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx`
- Modify: `src/modules/team/statistics/i18n/de.json`
- Modify: `src/modules/team/statistics/i18n/en.json`
- Modify: `src/modules/team/statistics/i18n/es.json`
- Modify: `src/modules/team/statistics/i18n/fr.json`
- Modify: `src/modules/team/statistics/i18n/it.json`
- Modify: `src/modules/team/statistics/i18n/pt.json`

- [ ] **Step 1: Write failing hook assertions**

Change the mocked query data in `useTeamStatistics.spec.tsx` to the envelope:

```ts
data: {
  stats: { avg_possession: 50 },
  optionalSources: { xg: 'empty' },
}
```

Render `h.xgStatus` in the test component and assert that the hook returns `data.avg_possession === 50` and `xgStatus === 'empty'`.

- [ ] **Step 2: Write failing table assertions**

Add `xgStatus="available"` to every existing `StatsTable` invocation. Add:

```tsx
it.each(['empty', 'error'] as const)('shows the neutral xG notice for %s', (xgStatus) => {
  render(
    <ThemeProvider theme={baseTheme}>
      <StatsTable stats={{ avg_possession: 55 }} xgStatus={xgStatus} />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('team.statistics.xg-unavailable')).toHaveTextContent(
    'Metriche xG non disponibili per questa selezione.',
  );
  expect(screen.getByText('Possesso medio')).toBeTruthy();
});

it('does not show the xG notice when the source is available', () => {
  render(
    <ThemeProvider theme={baseTheme}>
      <StatsTable stats={{ avg_xg_for: 1.4 }} xgStatus="available" />
    </ThemeProvider>,
  );
  expect(screen.queryByTestId('team.statistics.xg-unavailable')).toBeNull();
  expect(screen.getByText('xG medio')).toBeTruthy();
});
```

If this repository's matcher setup does not expose `toHaveTextContent`, read the notice node by test ID and assert its `props.children` instead.

- [ ] **Step 3: Update the screen mock contract**

In `TeamStatisticsTabScreen.test.tsx`, add `xgStatus: 'empty'` to the mocked hook result and assert that the screen forwards it by finding `team.statistics.xg-unavailable` while the existing heatmap and base statistics remain rendered.

- [ ] **Step 4: Run hook, table, and screen tests and confirm RED**

Run:

```powershell
npx jest src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx src/modules/team/statistics/__tests__/StatsTable.spec.tsx src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx --runInBand
```

Expected: failures because the hook does not unwrap the envelope and `StatsTable` has no xG status prop or notice.

- [ ] **Step 5: Unwrap the service result in the hook**

Use `TeamStatsResult` as the query type and return the stable compatibility surface:

```ts
const {
  data: result,
  isLoading,
  error,
  refetch,
} = useQuery<TeamStatsResult>({
  queryKey: teamStatisticsKeys.stats(teamId, filter, scopeKey),
  queryFn: ({ signal }: { signal?: AbortSignal }) =>
    getTeamStats(teamId, filter, competitionScope, signal),
  enabled: !!teamId,
  refetchOnWindowFocus: false,
  refetchOnReconnect: true,
  staleTime: 6 * 60 * 60 * 1000,
  gcTime: 24 * 60 * 60 * 1000,
  retry: 1,
});

return {
  filter,
  setFilter: onSetFilter,
  data: result?.stats ?? null,
  xgStatus: result?.optionalSources.xg ?? 'empty',
  isLoading,
  error,
  refetch,
} as const;
```

- [ ] **Step 6: Add the xG notice to `StatsTable`**

Add required prop `xgStatus: OptionalSourceStatus`. Keep the advanced group visible when status is not `available`, even when every advanced numeric row is absent:

```ts
const showXgUnavailable = xgStatus !== 'available';

.filter(
  (group) =>
    group.items.length > 0 || (group.key === 'advanced' && showXgUnavailable),
);
```

Inside the advanced group card, before its numeric items, render:

```tsx
{
  g.key === 'advanced' && showXgUnavailable ? (
    <Text testID="team.statistics.xg-unavailable" style={styles.xgUnavailableText}>
      {ts('availability.xgUnavailable', 'Metriche xG non disponibili per questa selezione.')}
    </Text>
  ) : null;
}
```

Use the existing muted/secondary text color and normal small text; do not add an error icon, full-screen state, or retry button.

- [ ] **Step 7: Forward status from the screen**

Destructure `xgStatus` from `useTeamStatistics` in `TeamStatisticsTabScreen.tsx` and pass `xgStatus={xgStatus}` to `StatsTable`. Do not include xG unavailability in `QueryState.error`; the base screen remains a success.

- [ ] **Step 8: Add all six translations**

Add `availability.xgUnavailable` to the existing namespace structure in every catalog:

```text
de: xG-Metriken sind für diese Auswahl nicht verfügbar.
en: xG metrics are not available for this selection.
es: Las métricas xG no están disponibles para esta selección.
fr: Les métriques xG ne sont pas disponibles pour cette sélection.
it: Metriche xG non disponibili per questa selezione.
pt: As métricas xG não estão disponíveis para esta seleção.
```

Keep each JSON file valid and preserve its current indentation/order conventions.

- [ ] **Step 9: Run UI tests and confirm GREEN**

Run:

```powershell
npx jest src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx src/modules/team/statistics/__tests__/StatsTable.spec.tsx src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx --runInBand
```

Expected: hook unwrapping, both unavailable statuses, available xG rendering, and the full screen test pass.

- [ ] **Step 10: Commit Task 4**

```powershell
git add src/modules/team/statistics/hooks/useTeamStatistics.ts src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx src/modules/team/statistics/components/StatsTable.tsx src/modules/team/statistics/__tests__/StatsTable.spec.tsx src/modules/team/statistics/screens/TeamStatisticsTabScreen.tsx src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx src/modules/team/statistics/i18n/de.json src/modules/team/statistics/i18n/en.json src/modules/team/statistics/i18n/es.json src/modules/team/statistics/i18n/fr.json src/modules/team/statistics/i18n/it.json src/modules/team/statistics/i18n/pt.json
git commit -m "feat: show unavailable team xg metrics"
```

---

### Task 5: Verify the complete remediation and record the handoff

**Files:**

- Modify: `docs/codex/status.md`
- Modify: `docs/codex/plan.md`

- [ ] **Step 1: Run the complete focused regression set**

```powershell
npx jest src/core/config/__tests__/app.config.test.ts src/core/config/__tests__/env.test.ts src/core/supabase/__tests__/client.test.ts scripts/__tests__/supabase-public-key-contract.test.js src/modules/team/statistics/__tests__/getTeamStats.spec.ts src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx src/modules/team/statistics/__tests__/StatsTable.spec.tsx src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx --runInBand
```

Expected: all suites and tests pass.

- [ ] **Step 2: Run module and repository verification**

```powershell
npm run module:verify -- team-statistics
npm run verify
```

Expected: module verification, lint, typecheck, and configured tests pass. If an unrelated pre-existing failure appears, capture its exact command/output and do not broaden this remediation to fix it.

- [ ] **Step 3: Inspect resolved Expo config without exposing values**

```powershell
$resolved = npx expo config --type public --json | ConvertFrom-Json
$extra = $resolved.extra
[pscustomobject]@{
  HasPublishable = [bool]$extra.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  HasLegacyAnon = $null -ne $extra.EXPO_PUBLIC_SUPABASE_ANON_KEY
}
```

Expected: `HasPublishable=True`, `HasLegacyAnon=False`. Do not print the key value.

- [ ] **Step 4: Scan tracked active surfaces for legacy contract references**

```powershell
git grep -n 'EXPO_PUBLIC_SUPABASE_ANON_KEY' -- app.config.js src scripts/e2e-contract-check.cjs docs/codex/e2e-data-account-contract.md
```

Expected: no output. Historical notes outside these active surfaces may describe the legacy rollout, but must not present it as current configuration.

- [ ] **Step 5: Scan tracked sources for concrete publishable values**

```powershell
git grep -n 'sb_publishable_' -- '*.md' '*.js' '*.cjs' '*.ts' '*.tsx' | Where-Object { $_ -notmatch 'sb_publishable_key|sb_publishable_\.\.\.' }
```

Expected: no output. The untracked backend handoff is excluded because `git grep` scans tracked files.

- [ ] **Step 6: Review the diff for scope and accidental key material**

```powershell
git status --short
git diff --check
git diff --stat HEAD~4..HEAD
git log --oneline -5
```

Expected: no whitespace errors; only the planned config, E2E hygiene, team-statistics, localization, and journal files are changed. Leave pre-existing `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` untracked.

- [ ] **Step 7: Append the remediation record**

Only after Steps 1-6 pass, append a dated `2026-07-18` entry to both `docs/codex/status.md` and `docs/codex/plan.md` recording:

- frontend runtime now requires `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`;
- tracked concrete publishable values and active anon fallbacks were removed;
- xG `available | empty | error` partial-success behavior and localized UI were added;
- verification commands and their exact results;
- no database/key mutation was performed;
- product/backend follow-up remains: decide whether `team_xg_stats` should receive a read policy or intentionally remain hidden.

- [ ] **Step 8: Commit the journals**

```powershell
git add docs/codex/status.md docs/codex/plan.md
git commit -m "docs: record Supabase frontend hardening"
```

- [ ] **Step 9: Perform final verification from committed HEAD**

Run:

```powershell
git status --short
npx jest src/core/config/__tests__/app.config.test.ts src/core/config/__tests__/env.test.ts src/core/supabase/__tests__/client.test.ts scripts/__tests__/supabase-public-key-contract.test.js src/modules/team/statistics/__tests__/getTeamStats.spec.ts src/modules/team/statistics/__tests__/useTeamStatistics.spec.tsx src/modules/team/statistics/__tests__/StatsTable.spec.tsx src/modules/team/statistics/__tests__/TeamStatisticsTabScreen.test.tsx --runInBand
npm run module:verify -- team-statistics
```

Expected: only the two known pre-existing untracked paths remain; focused and module verification are green. Report the separate backend RLS decision explicitly in the handoff.
