# League UI Follow-up Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the approved Quotes, Standings, league Statistics, Referee, and favorite-league UI refinements with regression coverage.

**Architecture:** Each module keeps its current data ownership and receives the smallest local contract change needed: terminal query enablement for Quotes, a derived form model for Standings, presentation-only sizing for Statistics/Home, and a data-derived slider maximum for Referee.

**Tech Stack:** TypeScript, React Native/Expo, TanStack Query, `@react-native-community/slider`, Jest and Testing Library.

## Global Constraints

- Ended Quotes seasons show only the terminal message and start no quote-data requests.
- Standings selector and form-result chips use transparent backgrounds.
- Forma replaces Gol; no fabricated results.
- Referee filtering remains inclusive and league averages remain unfiltered.
- Podium circles, carousel cards, navigation, and unrelated copy remain unchanged.
- Preserve unrelated working-tree files `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md`.
- Add no dependency.

---

### Task 1: Make ended Quotes a terminal-only flow

**Files:**

- Modify: `src/modules/leagues/quotes/hooks/useQuotesScreenData.ts`
- Modify: `src/modules/leagues/quotes/screens/QuotesScreen.tsx`
- Test: `src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx`

**Interfaces:**

- Produces: `useQuotesScreenData({ enabled })` with all three queries disabled when false.

- [ ] **Step 1: Strengthen the failing integration test**

For `seasonEnded`, assert:

```ts
expect(await findByText('Stagione conclusa')).toBeTruthy();
expect(queryByText(/Seleziona Partita/i)).toBeNull();
expect(queryByText('Tocca qui per azzerare tutte le selezioni')).toBeNull();
expect(queryByTestId('card-match')).toBeNull();
expect(queryByTestId('quotes.resetAll')).toBeNull();
expect(queries.getUpcomingMatchesForNextRound).not.toHaveBeenCalled();
```

Reset all query mocks in `beforeEach`.

- [ ] **Step 2: Run the Quotes integration test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx
```

Expected: FAIL because the match card/reset bar render and the match query runs.

- [ ] **Step 3: Add query enablement**

Extend options:

```ts
type UseQuotesScreenDataOptions = {
  leagueId: string;
  seasonId?: string | number | null;
  sanitizeSelections: (payload: {
    availableMarketIds?: string[];
    availableMatchIds?: string[];
  }) => void;
  state: Pick<QuotesState, 'category' | 'market' | 'match'>;
  enabled?: boolean;
};
```

Use:

```ts
enabled: enabled !== false;
```

for matches, and include the same guard in markets/odds:

```ts
enabled: enabled !== false && Boolean(fixtureId && category);
```

- [ ] **Step 4: Render the terminal branch**

After hooks are called, return:

```tsx
if (seasonEnded) {
  return (
    <View style={styles.container} testID="screen.league.quotes">
      <AppEmptyState
        subtitle={lq(
          'seasonEndedSubtitle',
          'La stagione è terminata: non possono esserci altre partite.',
        )}
        title={lq('seasonEndedTitle', 'Stagione conclusa')}
        testID="quotes.matches.seasonEnded"
      />
    </View>
  );
}
```

Pass `enabled: !seasonEnded` to the hook. Keep Rules of Hooks ordering intact.

- [ ] **Step 5: Run the Quotes suite and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/quotes/__tests__
```

Expected: PASS.

- [ ] **Step 6: Commit**

```powershell
git add src/modules/leagues/quotes/hooks/useQuotesScreenData.ts src/modules/leagues/quotes/screens/QuotesScreen.tsx src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx
git commit -m "fix: make ended quotes season terminal"
```

---

### Task 2: Add the Standings form model

**Files:**

- Modify: `src/modules/leagues/standings/utils/formDots.ts`
- Modify: `src/modules/leagues/standings/hooks/useStandingsViews.ts`
- Test: `src/modules/leagues/standings/__tests__/formDots.spec.ts`
- Test: `src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts`

**Interfaces:**

- Produces: `StandingsView = 'general' | 'home' | 'away' | 'form'`.
- Produces: `formResults: FormResult[]` and `formPoints: number` on each row.
- Produces: sortable column `formPoints`.

- [ ] **Step 1: Write failing form utility tests**

Add:

```ts
expect(getFormSummary('WWDLW')).toEqual({
  results: ['W', 'W', 'D', 'L', 'W'],
  points: 10,
});
expect(getFormSummary('W?D')).toEqual({
  results: ['W', 'U', 'D'],
  points: 4,
});
expect(getFormSummary(null)).toEqual({ results: [], points: 0 });
```

- [ ] **Step 2: Run utility tests and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/standings/__tests__/formDots.spec.ts
```

Expected: FAIL because `getFormSummary` does not exist.

- [ ] **Step 3: Implement `getFormSummary`**

```ts
export function getFormSummary(form: string | null): {
  results: FormResult[];
  points: number;
} {
  const results = getFormDots(form).map(({ result }) => result);
  return {
    results,
    points: results.reduce((sum, result) => sum + (result === 'W' ? 3 : result === 'D' ? 1 : 0), 0),
  };
}
```

- [ ] **Step 4: Write failing hook tests**

Replace the goals-view test with:

```ts
act(() => result.current.setView('form'));
expect(result.current.sortColumn).toBe('formPoints');
expect(result.current.sortDirection).toBe('desc');
expect(result.current.rows[0]).toMatchObject({
  formResults: ['W', 'W', 'D', 'L', 'W'],
  formPoints: 10,
});
```

Give the second team `form: 'LLLLL'` and assert the first team sorts first. Toggle
`setSort('formPoints')` and assert ascending order.

- [ ] **Step 5: Implement the hook contract**

Replace `goals` with `form`, add `formPoints` to `ViewSortColumn`, and enrich base rows:

```ts
const formSummary = getFormSummary(item.form ?? null);
return {
  teamId: item.team_id,
  name: item.team?.name ?? '',
  logo: item.team?.logo ?? null,
  position: officialPosition,
  officialPosition,
  ruleTypeId: item.standing_rule_type_id ?? null,
  form: item.form ?? null,
  formResults: formSummary.results,
  formPoints: formSummary.points,
  played: item.played,
  won: item.won,
  draw: item.draw,
  lost: item.lost,
  goalsFor: item.goals_for,
  goalsAgainst: item.goals_against,
  goalDifference: item.goalDifference,
  points: item.points,
  avgGoals: split?.goals.avgTotalGoals ?? 0,
  over25Pct: split?.goals.over25Pct ?? 0,
  bttsPct: split?.goals.bttsPct ?? 0,
};
```

In `setView`, set `formPoints/desc` for form and `position/asc` otherwise.

- [ ] **Step 6: Run hook and utility tests and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/standings/__tests__/formDots.spec.ts src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```powershell
git add src/modules/leagues/standings/utils/formDots.ts src/modules/leagues/standings/hooks/useStandingsViews.ts src/modules/leagues/standings/__tests__/formDots.spec.ts src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts
git commit -m "feat: derive standings recent form"
```

---

### Task 3: Render transparent Standings selectors and Forma

**Files:**

- Modify: `src/modules/leagues/standings/components/ViewModeToggle.tsx`
- Modify: `src/modules/leagues/standings/components/StandingsTable.tsx`
- Modify: `src/modules/leagues/standings/i18n/{de,en,es,fr,it,pt}.json`
- Test: `src/modules/leagues/standings/__tests__/ViewModeToggle.spec.tsx`
- Test: `src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx`

**Interfaces:**

- Consumes: form contract from Task 2.

- [ ] **Step 1: Write failing selector tests**

Assert the four IDs are `general`, `home`, `away`, `form`. Flatten every selector style and assert:

```ts
expect(style.backgroundColor ?? baseTheme.colors.transparent).toBe(baseTheme.colors.transparent);
```

Assert `goals` is absent and `form` respects `splitsReady` only if fixture splits are still needed.
Because form comes from standings, `form` must remain enabled even when splits are unavailable.

- [ ] **Step 2: Write failing Forma table tests**

Render `view="form"` and assert:

```ts
expect(getByText('Ultime 5')).toBeTruthy();
expect(getByText('Pt5')).toBeTruthy();
expect(getByTestId('standings.form.1')).toBeTruthy();
expect(getByTestId('sort-formPoints')).toBeTruthy();
expect(queryByTestId('sort-over25')).toBeNull();
```

Flatten each result indicator and assert `backgroundColor` is transparent.

- [ ] **Step 3: Run UI tests and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/standings/__tests__/ViewModeToggle.spec.tsx src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx
```

Expected: FAIL.

- [ ] **Step 4: Implement selector behavior**

Use:

```ts
const VIEWS: StandingsView[] = ['general', 'home', 'away', 'form'];
const needsSplits = item === 'home' || item === 'away';
```

Set base and active pill backgrounds to `theme.colors.transparent`; active state changes only
border/text.

- [ ] **Step 5: Implement Forma columns**

Replace the goals column branch with form:

```ts
type DisplayColumnKey = ViewSortColumn | 'formResults';

type ColumnDef = {
  key: DisplayColumnKey;
  label: string;
  width: number;
  sortable: boolean;
};

if (view === 'form') {
  return [
    { key: 'formResults', label: st('table.lastFive', 'Ultime 5'), width: 112, sortable: false },
    { key: 'formPoints', label: st('table.formPoints', 'Pt5'), width: 38, sortable: true },
  ];
}
```

Keep `formResults` outside `ViewSortColumn` and call `onSort` only after the existing
`column.sortable` branch has narrowed/cast the key. Render five small outlined transparent
indicators with localized letters
`V/N/P` and muted `–` for unknown/missing results. Render `formPoints` as a numeric cell.

- [ ] **Step 6: Update six locales**

Add `view.form`, `table.lastFive`, `table.formPoints`, and localized result letters where needed.
The Italian fallbacks are `Forma`, `Ultime 5`, `Pt5`, `V`, `N`, `P`.

- [ ] **Step 7: Run all Standings tests and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/standings/__tests__
```

Expected: PASS.

- [ ] **Step 8: Commit**

```powershell
git add src/modules/leagues/standings/components src/modules/leagues/standings/i18n src/modules/leagues/standings/__tests__
git commit -m "feat: replace standings goals with form"
```

---

### Task 4: Reduce podium logos further

**Files:**

- Modify: `src/modules/leagues/statistics/components/Leaderboard.tsx`
- Test: `src/modules/leagues/statistics/__tests__/Leaderboard.spec.tsx`

- [ ] **Step 1: Change the expected dimensions to RED**

Assert first place is `46 x 46` and second/third are `37 x 37`.

- [ ] **Step 2: Run the test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/statistics/__tests__/Leaderboard.spec.tsx
```

- [ ] **Step 3: Implement the 72% inset**

```ts
const logoSize = Math.round(avatarSize * 0.72);
avatar: {
  borderRadius: Math.round(logoSize / 2),
  height: logoSize,
  width: logoSize,
},
```

- [ ] **Step 4: Run the test and confirm GREEN**

Run Step 2. Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/modules/leagues/statistics/components/Leaderboard.tsx src/modules/leagues/statistics/__tests__/Leaderboard.spec.tsx
git commit -m "style: increase podium logo inset"
```

---

### Task 5: Make the Referee maximum data-driven

**Files:**

- Modify: `src/modules/leagues/referee/components/MinimumMatchesFilter.tsx`
- Modify: `src/modules/leagues/referee/screens/RefereeScreen.tsx`
- Test: `src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx`

**Interfaces:**

- Produces: `MinimumMatchesFilter({ value, maximumValue, onChange })`.

- [ ] **Step 1: Write failing dynamic-maximum tests**

Set referee counts to 5, 17, and 17. Assert:

```ts
expect(getByTestId('referee.minimumMatches.slider').props.maximumValue).toBe(17);
fireEvent(slider, 'slidingComplete', 17);
expect(getAllByTestId(/referee-row-/)).toHaveLength(2);
```

Rerender with maximum 9 after selecting 17 and assert the displayed value clamps to 9 and the
parent filter receives 9.

- [ ] **Step 2: Run the test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx
```

- [ ] **Step 3: Implement component bounds**

Add `maximumValue: number`; normalize:

```ts
const safeMaximum = Math.max(MIN_MATCHES, Math.round(maximumValue));
const clampMatches = (next: number) =>
  Math.min(safeMaximum, Math.max(MIN_MATCHES, Math.round(next)));
```

When `safeMaximum` falls below `value`, call `onChange(safeMaximum)` in an effect. Pass
`safeMaximum` to the native Slider.

- [ ] **Step 4: Derive the screen maximum**

```ts
const maximumMatches = useMemo(
  () => Math.max(1, ...sortedReferees.map((referee) => referee.matchesCount)),
  [sortedReferees],
);
```

Pass it to the filter. Keep `>= minimumMatches` and the unfiltered average band.

- [ ] **Step 5: Run all Referee tests and confirm GREEN**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/referee/__tests__
```

- [ ] **Step 6: Commit**

```powershell
git add src/modules/leagues/referee/components/MinimumMatchesFilter.tsx src/modules/leagues/referee/screens/RefereeScreen.tsx src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx
git commit -m "feat: derive referee match threshold"
```

---

### Task 6: Enlarge favorite-league logos

**Files:**

- Modify: `src/modules/homepage/home/components/LeagueCard.tsx`
- Test: `src/modules/homepage/home/__tests__/LeagueCard.test.tsx`

- [ ] **Step 1: Write the failing size assertion**

For size 140:

```ts
expect(StyleSheet.flatten(logo.props.style)).toMatchObject({
  height: 78.4,
  width: 78.4,
});
```

- [ ] **Step 2: Run the test and confirm RED**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/homepage/home/__tests__/LeagueCard.test.tsx
```

- [ ] **Step 3: Implement the size**

Change both dimensions from `size * 0.42` to `size * 0.56`. Keep `contentFit="contain"` and no
logo plate.

- [ ] **Step 4: Run the Home test and confirm GREEN**

Run Step 2. Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/modules/homepage/home/components/LeagueCard.tsx src/modules/homepage/home/__tests__/LeagueCard.test.tsx
git commit -m "style: enlarge favorite league logos"
```

---

### Task 7: UI bundle verification gate

**Files:**

- Modify: `src/modules/leagues/quotes/README.md`
- Modify: `src/modules/leagues/standings/README.md`
- Modify: `src/modules/leagues/statistics/README.md`
- Modify: `src/modules/leagues/referee/README.md`
- Modify: `src/modules/homepage/home/README.md`

- [ ] **Step 1: Run focused suites**

```powershell
npx jest --config jest.config.cjs --runInBand src/modules/leagues/quotes/__tests__ src/modules/leagues/standings/__tests__ src/modules/leagues/statistics/__tests__ src/modules/leagues/referee/__tests__ src/modules/homepage/home/__tests__
```

Expected: PASS.

- [ ] **Step 2: Run repository gates**

```powershell
npm run typecheck
npm run lint
npm test -- --runInBand
git diff --check
```

Expected: typecheck PASS, lint zero errors, full suite PASS, diff check PASS.

- [ ] **Step 3: Runtime smoke**

Verify ended Quotes, all four transparent Standings selectors, Forma order and Pt5, podium inset,
Referee maximum including tied maximum referees, and favorite logo scale on a compact device.

- [ ] **Step 4: Commit any documentation-only changes**

```powershell
git add src/modules/leagues/quotes/README.md src/modules/leagues/standings/README.md src/modules/leagues/statistics/README.md src/modules/leagues/referee/README.md src/modules/homepage/home/README.md
git commit -m "docs: update league follow-up behavior"
```
