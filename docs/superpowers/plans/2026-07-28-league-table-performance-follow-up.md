# League Table and Performance Follow-up Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver consistent transparent league filters, a simplified transparent Forma table,
remove unused next-match UI/data, and replace Performance Sintesi with four data-rich categories.

**Architecture:** Presentation changes remain local to their modules. Performance merges the
existing venue-specific team-stat table with `team_match_flow_stats` by team/league/season and
keeps missing flow values nullable so ranking and comparison logic can treat absence explicitly.

**Tech Stack:** TypeScript, React Native/Expo, TanStack Query, Supabase/Postgres read models, Zod,
Jest, Testing Library.

## Global Constraints

- Preserve `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md`.
- Add no dependency and create no new database object.
- Use transparent backgrounds for all scoped filter controls and Standings rows.
- Forma displays only team, last five, and Pt5.
- Performance exposes exactly Attacco, Costruzione, Difesa, Disciplina with four columns each.
- Performance never displays goals for or against.
- Missing Performance values render `—`, receive no heat rank, and sort last.

---

### Task 1: Align scoped filter controls

**Files:**

- Modify: `src/modules/leagues/statistics/components/ViewModeToggle.tsx`
- Modify: `src/modules/leagues/statistics/components/CategoryChips.tsx`
- Modify: `src/modules/leagues/performance/components/ViewModeToggle.tsx`
- Modify: `src/modules/leagues/performance/components/CategoryChips.tsx`
- Modify: `src/modules/leagues/referee/components/ViewModeToggle.tsx`
- Modify: `src/modules/leagues/referee/components/MetricChips.tsx`
- Modify: `src/modules/leagues/research/screens/ResearchScreen.tsx`
- Test: relevant component/screen tests in the four modules

**Interfaces:**

- Consumes: Standings visual contract `transparent + border/accent + compact semibold/bold text`.
- Produces: unchanged component props and accessibility behavior.

- [ ] **Step 1: Add failing style assertions**

Flatten active and inactive controls and assert:

```ts
expect(style.backgroundColor).toBe(baseTheme.colors.transparent);
expect(textStyle.fontSize).toBe(Math.max(10, baseTheme.fontSizes.xs - 1));
expect(textStyle.fontFamily).toBe(baseTheme.fonts.semibold);
expect(activeTextStyle.fontFamily).toBe(baseTheme.fonts.bold);
```

- [ ] **Step 2: Run scoped tests and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/statistics/__tests__ src/modules/leagues/performance/__tests__ src/modules/leagues/referee/__tests__ src/modules/leagues/research/__tests__/ResearchScreen.test.tsx
```

- [ ] **Step 3: Apply the shared visual values**

Set base and active backgrounds explicitly to `theme.colors.transparent`; use
`Math.max(10, theme.fontSizes.xs - 1)` with semibold inactive and bold active text. Preserve each
module's spacing and sort arrows.

- [ ] **Step 4: Re-run scoped tests and confirm GREEN**

Run Step 2. Expected: PASS.

---

### Task 2: Make Standings rows transparent and hide Forma rank

**Files:**

- Modify: `src/modules/leagues/standings/components/StandingsTable.tsx`
- Test: `src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx`

**Interfaces:**

- Produces: rank header/cell only when `view !== 'form'`.

- [ ] **Step 1: Add failing UI assertions**

Add stable identifiers and assert:

```ts
expect(StyleSheet.flatten(getByTestId('standings.row.1').props.style).backgroundColor).toBe(
  baseTheme.colors.transparent,
);
expect(queryByTestId('standings.rankHeader')).toBeNull();
expect(queryByTestId('standings.rank.1')).toBeNull();
```

Also assert the Forma headers remain `Squadra`, `Ultime 5`, and `Pt5`.

- [ ] **Step 2: Run the Standings UI test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx
```

- [ ] **Step 3: Implement conditional rank rendering**

Create:

```ts
const showRank = view !== 'form';
```

Use it around both rank header and rank text. Change row background to
`theme.colors.transparent`; preserve `officialPosition` in the row model for sorting.

- [ ] **Step 4: Run all Standings tests and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/standings/__tests__
```

---

### Task 3: Remove Teams next-match UI and request

**Files:**

- Modify: `src/modules/leagues/teams/components/TeamsCarousel.tsx`
- Modify: `src/modules/leagues/teams/hooks/useTeamsDirectory.ts`
- Test: `src/modules/leagues/teams/__tests__/TeamList.spec.tsx`
- Test: `src/modules/leagues/teams/__tests__/useTeamsDirectory.spec.ts`

**Interfaces:**

- Produces: `TeamDirectoryRow` without `nextFixture`.
- Preserves: existing team/standings queries and refresh.

- [ ] **Step 1: Add failing UI/query tests**

Assert:

```ts
expect(queryByText(/Prossima:/i)).toBeNull();
expect(queryByText(/Sarpsborg 08/i)).toBeNull();
expect(fetchNextFixtures).not.toHaveBeenCalled();
```

- [ ] **Step 2: Run Teams tests and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/teams/__tests__
```

- [ ] **Step 3: Remove the chip and unused composition**

Delete `CalendarClock`, date formatting, next-pill styles/rendering, the next-fixtures query, its
row property, merge dependency, and refresh call. Keep `fetchNextFixtures.ts` unchanged.

- [ ] **Step 4: Run Teams tests and confirm GREEN**

Run Step 2. Expected: PASS.

---

### Task 4: Extend the Performance read model

**Files:**

- Modify: `src/modules/leagues/performance/services/schemas.ts`
- Modify: `src/modules/leagues/performance/services/queries.ts`
- Modify: `src/modules/leagues/performance/services/queryKeys.ts`
- Test: `src/modules/leagues/performance/__tests__/queries.test.ts`
- Test: `src/modules/leagues/performance/__tests__/queryKeys.test.ts`

**Interfaces:**

- Produces nullable `TeamStats` fields:

```ts
avg_dangerous_attacks_for: number | null;
avg_passes_for: number | null;
pass_accuracy_for_pct: number | null;
cross_accuracy_for_pct: number | null;
```

- [ ] **Step 1: Write failing merge tests**

Mock `team_general_stats` and `team_match_flow_stats`, verify both start, verify the flow query uses
`venue = general` plus league/season, and expect the returned team row to contain the four flow
fields. Add a missing-flow case that expects all four to be `null`.

- [ ] **Step 2: Run query tests and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/performance/__tests__/queries.test.ts
```

- [ ] **Step 3: Implement validation and merge**

Add a Zod schema for `team_match_flow_stats`, map UI view modes to
`general | home | away`, start both Supabase builders before awaiting:

```ts
const [baseResult, flowResult] = await Promise.all([baseQuery, flowQuery]);
```

Index valid flow rows by team/league/season and merge nullable metrics into adapted base rows.
Throw either Supabase error through the existing observable error contract.

Version the persisted stats key under the unchanged invalidation prefix:

```ts
['leagues', 'performance', 'stats', 'v2', leagueId, viewMode, 'season', seasonId];
```

This prevents hydration of legacy cached rows after release upgrades.

- [ ] **Step 4: Run query and hook tests and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/performance/__tests__/queries.test.ts src/modules/leagues/performance/__tests__/useTeamPerformance.test.ts
```

---

### Task 5: Implement four Performance categories and nullable ranking

**Files:**

- Modify: `src/modules/leagues/performance/utils/grid.ts`
- Modify: `src/modules/leagues/performance/utils/format.ts`
- Modify: `src/modules/leagues/performance/components/PerformanceGrid.tsx`
- Modify: `src/modules/leagues/performance/components/ComparePanel.tsx`
- Modify: `src/modules/leagues/performance/screens/PerformanceScreen.tsx`
- Test: `src/modules/leagues/performance/__tests__/grid.test.ts`
- Test: `src/modules/leagues/performance/__tests__/format.test.ts`
- Test: `src/modules/leagues/performance/__tests__/PerformanceGrid.test.tsx`
- Test: `src/modules/leagues/performance/__tests__/ComparePanel.test.tsx`
- Test: `src/modules/leagues/performance/__tests__/PerformanceScreen.test.tsx`

**Interfaces:**

- Produces: `PerfCategoryKey = 'attacco' | 'costruzione' | 'difesa' | 'disciplina'`.
- Produces: `GridColumn.getValue(row): number | null`.

- [ ] **Step 1: Write failing category/formula tests**

Assert exact category order and sixteen keys. Use representative rows to assert shot accuracy,
box share, non-blocked share, conceded accuracy, conceded box share, and save percentage. Assert a
zero denominator returns `null`.

- [ ] **Step 2: Write failing nullable rank/sort/compare tests**

Assert missing rows have no rank entry, sort after real values for best-first and worst-first,
render `—`, and do not beat an available value in ComparePanel.

- [ ] **Step 3: Run Performance tests and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/performance/__tests__
```

- [ ] **Step 4: Implement column factories and null behavior**

Add raw and derived column builders. Use:

```ts
function ratioPct(numerator: number, denominator: number): number | null {
  return denominator > 0 ? Math.min(100, Math.max(0, (numerator / denominator) * 100)) : null;
}
```

Filter `null` values before ranking. In sorting, branch on availability before direction. Format a
missing value as `—`.

- [ ] **Step 5: Set Attacco as the default**

Initialize category and first sort key from `getCategoryByKey('attacco')`.

- [ ] **Step 6: Run Performance tests and confirm GREEN**

Run Step 3. Expected: PASS.

---

### Task 6: Update Performance localization and documentation

**Files:**

- Modify: `src/modules/leagues/performance/i18n/de.json`
- Modify: `src/modules/leagues/performance/i18n/en.json`
- Modify: `src/modules/leagues/performance/i18n/es.json`
- Modify: `src/modules/leagues/performance/i18n/fr.json`
- Modify: `src/modules/leagues/performance/i18n/it.json`
- Modify: `src/modules/leagues/performance/i18n/pt.json`
- Modify: `src/modules/leagues/performance/README.md`
- Modify: `src/modules/leagues/standings/README.md`
- Modify: `src/modules/leagues/teams/README.md`

**Interfaces:**

- Produces translated `categories.costruzione`, metric titles, and compact column labels.

- [ ] **Step 1: Add all six locale keys**

Provide localized category/metric labels for shot accuracy, box share, non-blocked shots,
dangerous attacks, passes, pass/cross accuracy, conceded shot/box share, save percentage,
interceptions, and fouls suffered. Remove visible Sintesi references.

- [ ] **Step 2: Update module documentation**

Document the four-category contract, the existing match-flow view merge, missing-value semantics,
transparent Forma rows, hidden Forma rank, and removal of Teams next-fixture fetching.

- [ ] **Step 3: Run JSON/i18n and affected suites**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/performance/__tests__ src/modules/leagues/standings/__tests__ src/modules/leagues/teams/__tests__
```

---

### Task 7: Verification and live smoke

**Files:**

- Verify only.

- [ ] **Step 1: Run affected suites**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/statistics/__tests__ src/modules/leagues/performance/__tests__ src/modules/leagues/referee/__tests__ src/modules/leagues/research/__tests__ src/modules/leagues/standings/__tests__ src/modules/leagues/teams/__tests__
```

- [ ] **Step 2: Run repository gates**

```powershell
npm run typecheck
npm run lint
npm test -- --runInBand
git diff --check
```

- [ ] **Step 3: Run live read-only data smoke**

Query `team_match_flow_stats` for Serie A's current season and `general`, `home`, and `away`.
Confirm expected team coverage and non-null construction metrics without printing credentials.

- [ ] **Step 4: Audit final scope**

Review `git diff --stat`, `git status --short`, and requirement-to-file coverage. Confirm the two
pre-existing untracked user artifacts remain untouched.
