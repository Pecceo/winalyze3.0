# League Surface Polish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the approved league-surface visual cleanup and the associated season, standings, referee, and matchday behavior fixes with focused regression coverage.

**Architecture:** Keep each change inside its existing Expo/React Native module and expose only the smallest new interfaces: an explicit `seasonEnded` prop for Quotes, a pure standings normalization helper, a referee-specific slider component, and a locale-aware matchday range formatter. UI-only transparency and sizing changes remain local to their components, while route/context-dependent decisions stay in the route layer.

**Tech Stack:** Expo Router, React Native, TypeScript, TanStack Query, React Native Testing Library, Jest, existing theme/i18n helpers, `@react-native-community/slider`.

## Global Constraints

- Preserve all unrelated user changes already present in the working tree.
- Follow the existing Expo, React Native, theme, localization, and module-test conventions.
- Use transparent card wrappers without tint, outline, shadow, or glow where transparency was requested.
- Keep changes local to the affected modules; do not add new dependencies or database migrations.
- Add regression coverage before production changes and verify each affected module.
- Leave `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` untouched.

---

### Task 1: League Header Logo and Percentage Progress

**Files:**

- Modify: `src/app-lib/league/LeagueHeader.tsx`
- Test: `src/app-lib/league/__tests__/LeagueHeader.test.tsx`

**Interfaces:**

- Consumes: `LeagueContextValue.leagueData.progress.playedMatches`, `totalMatches`, and `endingAt`.
- Produces: `league-header-logo-wrap` test surface and a rounded percentage string derived from the same clamped ratio as the progress bar.

- [x] **Step 1: Write failing header regressions**

Add a logo wrapper assertion and update the progress assertion:

```tsx
const logoWrapStyle = StyleSheet.flatten(getByTestId('league-header-logo-wrap').props.style);
expect(logoWrapStyle.backgroundColor).toBe('transparent');
expect(getByText('50% · fine 30 nov')).toBeTruthy();
expect(queryByText('5/10 partite')).toBeNull();
```

- [x] **Step 2: Run the focused test and verify red**

Run:

```powershell
npx jest src/app-lib/league/__tests__/LeagueHeader.test.tsx --runInBand
```

Expected: FAIL because the wrapper has no test id, retains the white background, and renders the match fraction.

- [x] **Step 3: Implement transparent logo and percentage detail**

Remove `LEAGUE_LOGO_BG`, make the wrapper transparent, expose its test id, and build detail from `progressRatio`:

```tsx
logoWrap: {
  alignItems: 'center',
  backgroundColor: theme.colors.transparent,
  borderRadius: theme.radius.lg,
  height: logoSize,
  justifyContent: 'center',
  width: logoSize,
},

const progressPercent = Math.round(progressRatio * 100);
if (showProgress) {
  progressDetailParts.push(`${progressPercent}%`);
  if (!seasonEnded && endShort) {
    progressDetailParts.push(ld('header.endsOn', 'fine {{date}}', { date: endShort }));
  }
}

<View style={styles.logoWrap} testID="league-header-logo-wrap">
```

Keep `Stagione conclusa` and the existing progress-fill width unchanged.

- [x] **Step 4: Run the focused test and verify green**

Run:

```powershell
npx jest src/app-lib/league/__tests__/LeagueHeader.test.tsx --runInBand
```

Expected: PASS.

- [x] **Step 5: Commit the header task**

```powershell
git add src/app-lib/league/LeagueHeader.tsx src/app-lib/league/__tests__/LeagueHeader.test.tsx
git commit -m "fix: polish league header progress"
```

---

### Task 2: Favorite League Logo Without Plate

**Files:**

- Modify: `src/modules/homepage/home/components/LeagueCard.tsx`
- Test: `src/modules/homepage/home/__tests__/LeagueCard.test.tsx`

**Interfaces:**

- Consumes: the existing `logoUri` and `styles.logo`.
- Produces: a direct image node identified by `home.league.<id>.logo`; no `logoPlate` wrapper or shadow.

- [x] **Step 1: Write the failing carousel regression**

```tsx
const { getByTestId, queryByTestId } = renderWithTheme(<LeagueCard {...props} id={384} />);
expect(getByTestId('home.league.384.logo')).toBeTruthy();
expect(queryByTestId('home.league.384.logoPlate')).toBeNull();
```

- [x] **Step 2: Run the focused test and verify red**

Run:

```powershell
npx jest src/modules/homepage/home/__tests__/LeagueCard.test.tsx --runInBand
```

Expected: FAIL because the image has no stable test id and remains nested in the plate.

- [x] **Step 3: Remove the plate**

Delete the `logoPlate` style and render the image directly:

```tsx
{
  logoUri ? (
    <Image
      contentFit="contain"
      source={{ uri: logoUri }}
      style={styles.logo}
      testID={`home.league.${id}.logo`}
    />
  ) : null;
}
```

- [x] **Step 4: Run the focused test and verify green**

Run:

```powershell
npx jest src/modules/homepage/home/__tests__/LeagueCard.test.tsx --runInBand
```

Expected: PASS.

- [x] **Step 5: Commit the favorite-card task**

```powershell
git add src/modules/homepage/home/components/LeagueCard.tsx src/modules/homepage/home/__tests__/LeagueCard.test.tsx
git commit -m "fix: remove favorite league logo plate"
```

---

### Task 3: Account Header Without Subscription Plan

**Files:**

- Modify: `src/modules/homepage/account/components/ProfileHeaderCard.tsx`
- Modify: `src/modules/homepage/account/screens/AccountScreen.tsx`
- Modify: `src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx`
- Modify: account tests that mock `services/plans` only for `AccountScreen`

**Interfaces:**

- Consumes: profile username, email, birth date, and edit callback.
- Produces: `ProfileHeaderCardProps` without `planName`; `AccountScreen` no longer calls `usePlanName`.

- [x] **Step 1: Write the failing account regression**

Render a successful account profile and assert that neither free-plan nor paid-plan copy appears:

```tsx
expect(queryByText(COPY.planFreeLabel)).toBeNull();
expect(queryByText(COPY.planUnknown)).toBeNull();
expect(mockUsePlanName).not.toHaveBeenCalled();
```

- [x] **Step 2: Run the account module test and verify red**

Run:

```powershell
npx jest src/modules/homepage/account/__tests__/AccountScreen.states.spec.tsx --runInBand
```

Expected: FAIL because `AccountScreen` still invokes `usePlanName` and passes the plan label.

- [x] **Step 3: Remove the plan UI contract**

In `ProfileHeaderCard`, remove `Crown`, `planName`, `planBadge`, `planText`, and the conditional badge. In `AccountScreen`, remove:

```tsx
import { usePlanName } from '@/modules/homepage/account/services/plans';

const planQuery = usePlanName(profile.data?.planId);
const planName =
  planQuery.data?.name ?? (profile.data?.planId ? COPY.planUnknown : COPY.planFreeLabel);
```

and pass only:

```tsx
<ProfileHeaderCard
  birthDate={profile.data?.birthDate}
  email={profile.data?.email}
  onEditBirthDate={() => setShowBirthDate(true)}
  username={profile.data?.username}
/>
```

Remove obsolete `services/plans` mocks from affected account tests; do not delete the service file.

- [x] **Step 4: Run account verification**

Run:

```powershell
npm run module:verify -- homepage-account
```

Expected: PASS.

- [x] **Step 5: Commit the account task**

```powershell
git add src/modules/homepage/account
git commit -m "fix: hide account subscription plan"
```

---

### Task 4: Research Transparency and Season Reset

**Files:**

- Modify: `src/modules/leagues/research/screens/ResearchScreen.tsx`
- Modify: `src/modules/leagues/research/components/ResearchResultCard.tsx`
- Test: `src/modules/leagues/research/__tests__/ResearchScreen.test.tsx`

**Interfaces:**

- Consumes: `leagueId` and `seasonId` props.
- Produces: `research.filters` and `research.result.<id>` transparent wrappers; a scope-change effect that clears only submitted results and match/season modals.

- [x] **Step 1: Write failing transparency and reset tests**

Add stable wrapper ids where needed and assert flattened styles:

```tsx
expect(StyleSheet.flatten(getByTestId('research.filters').props.style)).toMatchObject({
  backgroundColor: 'transparent',
  borderWidth: 0,
});
expect(StyleSheet.flatten(getByTestId('research.result.player-1').props.style)).toMatchObject({
  backgroundColor: 'transparent',
  borderWidth: 0,
});
```

Exercise a real prop change after submitting:

```tsx
const view = renderWithTheme(<ResearchScreen leagueId="99" seasonId={2025} />);
fireEvent.press(view.getByText('Cerca'));
expect(await view.findByText('Risultati')).toBeTruthy();
view.rerender(<ResearchScreen leagueId="99" seasonId={2026} />);
expect(view.queryByText('Risultati')).toBeNull();
expect(mockUseResearchPlayers).toHaveBeenLastCalledWith(null);
```

- [x] **Step 2: Run Research tests and verify red**

Run:

```powershell
npx jest src/modules/leagues/research/__tests__/ResearchScreen.test.tsx --runInBand
```

Expected: FAIL on opaque wrapper styles and stale results after `seasonId` changes.

- [x] **Step 3: Implement transparent wrappers and scoped reset**

Change only the outer card styles:

```tsx
card: {
  backgroundColor: theme.colors.transparent,
  borderRadius: theme.radius.lg,
  borderWidth: 0,
  // existing spacing remains
},
```

Track the previous scope so initial mount does not alter normal defaults:

```tsx
const previousScopeRef = useRef({ leagueId, seasonId });

useEffect(() => {
  const previous = previousScopeRef.current;
  if (previous.leagueId !== leagueId || previous.seasonId !== seasonId) {
    setSearchSnapshot(null);
    setLastMatchActions(null);
    setMatchStatsRequest(null);
    setSeasonStatsPlayer(null);
  }
  previousScopeRef.current = { leagueId, seasonId };
}, [leagueId, seasonId]);
```

Keep `categoryId`, `positionId`, `filtersByCategory`, and `liveValuesByCategory` unchanged.

- [x] **Step 4: Run Research verification**

Run:

```powershell
npm run module:verify -- leagues-research
```

Expected: PASS.

- [x] **Step 5: Commit the Research task**

```powershell
git add src/modules/leagues/research
git commit -m "fix: reset and flatten league research"
```

---

### Task 5: Terminal Empty State for Finished Quotes Seasons

**Files:**

- Modify: `app/league/[id]/(tabs)/quotes.tsx`
- Modify: `src/modules/leagues/quotes/screens/QuotesScreen.tsx`
- Modify: `src/modules/leagues/quotes/i18n/it.json`
- Modify: `src/modules/leagues/quotes/i18n/en.json`
- Modify: `src/modules/leagues/quotes/i18n/de.json`
- Modify: `src/modules/leagues/quotes/i18n/fr.json`
- Modify: `src/modules/leagues/quotes/i18n/es.json`
- Modify: `src/modules/leagues/quotes/i18n/pt.json`
- Test: `src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx`
- Create: `app/league/[id]/(tabs)/__tests__/quotes.route.test.tsx`

**Interfaces:**

- Consumes: selected season option, league progress, and `endingAt`.
- Produces: `QuotesScreenProps.seasonEnded?: boolean`, and `empty.seasonEndedTitle` / `empty.seasonEndedSubtitle` translations.

- [x] **Step 1: Write failing screen and route tests**

For the screen:

```tsx
renderWithClient(<QuotesScreen leagueId="L1" seasonId={2025} seasonEnded />);
expect(await findByText('Stagione conclusa')).toBeTruthy();
expect(getByText('La stagione è terminata: non possono esserci altre partite.')).toBeTruthy();
expect(queryByText('Riprova')).toBeNull();
```

For the route, mock historical selection, completed progress, and past ending date in separate cases and assert:

```tsx
expect(mockQuotesScreen).toHaveBeenCalledWith(
  expect.objectContaining({ seasonEnded: true }),
  undefined,
);
```

- [x] **Step 2: Run the focused Quotes tests and verify red**

Run:

```powershell
npx jest src/modules/leagues/quotes/__tests__/QuotesScreen.int.test.tsx "app/league/[id]/(tabs)/__tests__/quotes.route.test.tsx" --runInBand
```

Expected: FAIL because the prop and terminal empty state do not exist.

- [x] **Step 3: Derive and render season-ended state**

In the route, calculate:

```tsx
const selectedSeason = league?.seasonOptions.find((option) => option.id === seasonId);
const progress = league?.leagueData?.progress;
const endingAt = league?.leagueData?.endingAt;
const endingTime = endingAt ? new Date(endingAt).getTime() : Number.NaN;
const seasonEnded =
  selectedSeason?.current === false ||
  (typeof progress?.playedMatches === 'number' &&
    typeof progress?.totalMatches === 'number' &&
    progress.totalMatches > 0 &&
    progress.playedMatches >= progress.totalMatches) ||
  (Number.isFinite(endingTime) && endingTime < Date.now());
```

Pass `seasonEnded` explicitly. In `QuotesScreen`, branch only the match-list empty state:

```tsx
renderEmpty={() =>
  seasonEnded ? (
    <AppEmptyState
      subtitle={lq(
        'empty.seasonEndedSubtitle',
        'La stagione è terminata: non possono esserci altre partite.',
      )}
      testID="quotes.matches.seasonEnded"
      title={lq('empty.seasonEndedTitle', 'Stagione conclusa')}
    />
  ) : (
    <AppEmptyState
      actionLabel={lq('retry', 'Riprova')}
      onAction={matchesQ.refetch}
      testID="quotes.matches.empty"
      title={lq('empty.matches', 'Nessuna partita disponibile per questo campionato')}
    />
  )
}
```

Add equivalent natural translations for all six locale files.

- [x] **Step 4: Run Quotes verification**

Run:

```powershell
npm run module:verify -- leagues-quotes
```

Expected: PASS.

- [x] **Step 5: Commit the Quotes task**

```powershell
git add -- 'app/league/[id]/(tabs)/quotes.tsx' 'app/league/[id]/(tabs)/__tests__/quotes.route.test.tsx' src/modules/leagues/quotes
git commit -m "fix: explain finished quotes seasons"
```

---

### Task 6: Standings Fallback Order and Complete General Columns

**Files:**

- Create: `src/modules/leagues/standings/utils/normalizeStandings.ts`
- Modify: `src/modules/leagues/standings/hooks/useStandings.ts`
- Modify: `src/modules/leagues/standings/hooks/useStandingsViews.ts`
- Modify: `src/modules/leagues/standings/components/StandingsTable.tsx`
- Test: `src/modules/leagues/standings/__tests__/normalizeStandings.spec.ts`
- Test: `src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts`
- Test: `src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx`

**Interfaces:**

- Consumes: `Standing[]` with nullable `position`, `points`, `goalDifference`, `goals_for`, and `team_name`.
- Produces: `normalizeDefaultStandings(items: Standing[]): Standing[]`; view rows containing `goalsFor` and `goalsAgainst`.

- [x] **Step 1: Write failing normalization and column tests**

```ts
it('orders missing positions by points, difference, goals for, then name', () => {
  const rows = normalizeDefaultStandings([
    standing({ team_name: 'Zeta', position: null, points: 20, goalDifference: 10, goals_for: 30 }),
    standing({ team_name: 'Beta', position: null, points: 25, goalDifference: 3, goals_for: 22 }),
    standing({ team_name: 'Alpha', position: null, points: 20, goalDifference: 10, goals_for: 30 }),
  ]);
  expect(rows.map((row) => [row.position, row.team_name])).toEqual([
    [1, 'Beta'],
    [2, 'Alpha'],
    [3, 'Zeta'],
  ]);
});
```

Update general UI assertions:

```tsx
for (const header of ['G', 'V', 'N', 'P', 'GF', 'GS', 'Pt']) {
  expect(getByText(header)).toBeTruthy();
}
expect(queryByText('Forma')).toBeNull();
expect(queryByText('DR')).toBeNull();
```

Assert home/away rows expose `goalsFor` and `goalsAgainst` from the venue split.

- [x] **Step 2: Run Standings tests and verify red**

Run:

```powershell
npx jest src/modules/leagues/standings/__tests__/normalizeStandings.spec.ts src/modules/leagues/standings/__tests__/useStandingsViews.spec.ts src/modules/leagues/standings/__tests__/StandingsTable.ui.spec.tsx --runInBand
```

Expected: FAIL because normalization and the new columns do not exist.

- [x] **Step 3: Implement deterministic normalization**

```ts
import type { Standing } from '../services/schemas';

const numberOrZero = (value: unknown) => (Number.isFinite(Number(value)) ? Number(value) : 0);

export function normalizeDefaultStandings(items: Standing[]): Standing[] {
  const hasCompleteOfficialPositions = items.every(
    (item) => typeof item.position === 'number' && Number.isFinite(item.position),
  );

  const ordered = [...items].sort((a, b) => {
    if (hasCompleteOfficialPositions) return numberOrZero(a.position) - numberOrZero(b.position);
    return (
      numberOrZero(b.points) - numberOrZero(a.points) ||
      numberOrZero(b.goalDifference) - numberOrZero(a.goalDifference) ||
      numberOrZero(b.goals_for) - numberOrZero(a.goals_for) ||
      (a.team_name ?? '').localeCompare(b.team_name ?? '')
    );
  });

  return hasCompleteOfficialPositions
    ? ordered
    : ordered.map((item, index) => ({ ...item, position: index + 1 }));
}
```

Call this helper before the hook's user-selected sort. Extend `StandingViewRow`:

```ts
goalsFor: number;
goalsAgainst: number;
```

Map general values from `goals_for` / `goals_against` and venue values from `split.goalsFor` / `split.goalsAgainst`.

- [x] **Step 4: Replace general table columns**

Use sortable compact columns:

```tsx
const generalColumns = [
  { key: 'played', label: 'G' },
  { key: 'won', label: 'V' },
  { key: 'draw', label: 'N' },
  { key: 'lost', label: 'P' },
  { key: 'goalsFor', label: 'GF' },
  { key: 'goalsAgainst', label: 'GS' },
  { key: 'points', label: 'Pt' },
] as const;
```

Remove general-view form dots and goal-difference cells only; retain goal-difference behavior in views where it remains part of the established UI.

- [x] **Step 5: Run Standings verification**

Run:

```powershell
npm run module:verify -- leagues-standings
```

Expected: PASS.

- [x] **Step 6: Commit the Standings task**

```powershell
git add src/modules/leagues/standings
git commit -m "fix: normalize standings and expose results"
```

---

### Task 7: Statistics Podium Logo Inset

**Files:**

- Modify: `src/modules/leagues/statistics/components/Leaderboard.tsx`
- Test: `src/modules/leagues/statistics/__tests__/Leaderboard.spec.tsx`

**Interfaces:**

- Consumes: existing podium `avatarSize` values of 64 and 52.
- Produces: image dimensions of `avatarSize - 10`, leaving the outer medal circle unchanged.

- [x] **Step 1: Write the failing inset assertion**

Expose an image id and assert both ranks:

```tsx
expect(
  StyleSheet.flatten(getByTestId('league.statistics.podium.1.image').props.style),
).toMatchObject({
  height: 54,
  width: 54,
});
expect(
  StyleSheet.flatten(getByTestId('league.statistics.podium.2.image').props.style),
).toMatchObject({
  height: 42,
  width: 42,
});
```

- [x] **Step 2: Run the focused test and verify red**

Run:

```powershell
npx jest src/modules/leagues/statistics/__tests__/Leaderboard.spec.tsx --runInBand
```

Expected: FAIL because the image is `avatarSize - 5` and has no test id.

- [x] **Step 3: Increase the inset**

```tsx
avatar: {
  borderRadius: Math.round((avatarSize - 10) / 2),
  height: avatarSize - 10,
  width: avatarSize - 10,
},

<Image
  contentFit="contain"
  source={{ uri: item.imageUri }}
  style={styles.avatar}
  testID={`league.statistics.podium.${rank}.image`}
/>
```

- [x] **Step 4: Run Statistics verification**

Run:

```powershell
npm run module:verify -- leagues-statistics
```

Expected: PASS.

- [x] **Step 5: Commit the Statistics task**

```powershell
git add src/modules/leagues/statistics
git commit -m "fix: inset league podium logos"
```

---

### Task 8: Referee Transparency and Minimum-Matches Slider

**Files:**

- Create: `src/modules/leagues/referee/components/MinimumMatchesFilter.tsx`
- Modify: `src/modules/leagues/referee/components/LeagueAverageBand.tsx`
- Modify: `src/modules/leagues/referee/components/RefereeRanking.tsx`
- Modify: `src/modules/leagues/referee/screens/RefereeScreen.tsx`
- Modify: `src/modules/leagues/referee/i18n/it.json`
- Modify: `src/modules/leagues/referee/i18n/en.json`
- Modify: `src/modules/leagues/referee/i18n/de.json`
- Modify: `src/modules/leagues/referee/i18n/fr.json`
- Modify: `src/modules/leagues/referee/i18n/es.json`
- Modify: `src/modules/leagues/referee/i18n/pt.json`
- Test: `src/modules/leagues/referee/__tests__/components.test.tsx`
- Test: `src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx`

**Interfaces:**

- Consumes: referee `matchesCount`, existing ranking rows, and existing Slider dependency.
- Produces: `MinimumMatchesFilterProps { value: number; onChange(value: number): void }`; visible ranking filtered to `matchesCount >= value`; averages remain unfiltered.

- [x] **Step 1: Write failing component and screen tests**

```tsx
expect(StyleSheet.flatten(getByTestId('referee-average-band').props.style)).toMatchObject({
  backgroundColor: 'transparent',
  borderWidth: 0,
});
expect(StyleSheet.flatten(getByTestId('referee-ranking-row.1').props.style)).toMatchObject({
  backgroundColor: 'transparent',
  borderWidth: 0,
});
```

Mock the native slider and change it to 6:

```tsx
fireEvent(getByTestId('referee.minimumMatches.slider'), 'valueChange', 6);
expect(queryByText('Arbitro 5')).toBeNull();
expect(getByText('Arbitro 10')).toBeTruthy();
expect(getByTestId('referee-average-band')).toHaveTextContent('9');
```

Then set 10 when all rows are below it and assert the inline filtered-empty copy while controls remain mounted.

- [x] **Step 2: Run Referee tests and verify red**

Run:

```powershell
npx jest src/modules/leagues/referee/__tests__/components.test.tsx src/modules/leagues/referee/__tests__/RefereeScreen.test.tsx --runInBand
```

Expected: FAIL because the wrappers are opaque and the filter is absent.

- [x] **Step 3: Implement the slider component**

Mirror the Research interaction with a referee-local component:

```tsx
type MinimumMatchesFilterProps = {
  value: number;
  onChange: (value: number) => void;
};

export function MinimumMatchesFilter({ value, onChange }: MinimumMatchesFilterProps) {
  const theme = useAppTheme();
  return (
    <View testID="referee.minimumMatches">
      <View>
        <Text>{rf('filters.minimumMatches', 'Minimo partite giocate')}</Text>
        <Text testID="referee.minimumMatches.value">{value}</Text>
      </View>
      <Slider
        maximumTrackTintColor={theme.colors.border}
        maximumValue={10}
        minimumTrackTintColor={theme.colors.accent}
        minimumValue={1}
        onValueChange={(next) => onChange(Math.round(next))}
        step={1}
        testID="referee.minimumMatches.slider"
        thumbTintColor={theme.colors.accent}
        value={value}
      />
    </View>
  );
}
```

Use the same horizontal spacing and label/value presentation as Research's `FilterSlider`.

- [x] **Step 4: Apply filtering and transparent surfaces**

In `RefereeScreen`:

```tsx
const [minimumMatches, setMinimumMatches] = useState(1);
const visibleReferees = useMemo(
  () => sortedReferees.filter((referee) => referee.matchesCount >= minimumMatches),
  [minimumMatches, sortedReferees],
);
```

Render `MinimumMatchesFilter` between `MetricChips` and `LeagueAverageBand`. Pass `visibleReferees` only to `RefereeRanking`; leave the `averages` object untouched. When empty, render:

```tsx
<AppEmptyState
  subtitle={rf('filters.emptySubtitle', 'Riduci il minimo di partite per vedere altri arbitri.')}
  testID="referee.filtered-empty"
  title={rf('filters.emptyTitle', 'Nessun arbitro raggiunge il minimo selezionato')}
/>
```

Set only outer `band` and ranking `card` styles to transparent/borderless. Add all locale strings.

- [x] **Step 5: Run Referee verification**

Run:

```powershell
npm run module:verify -- leagues-referee
```

Expected: PASS.

- [x] **Step 6: Commit the Referee task**

```powershell
git add src/modules/leagues/referee
git commit -m "feat: filter referee rankings by matches"
```

---

### Task 9: Locale-Aware Matchday Date Range

**Files:**

- Modify: `src/modules/leagues/matchday/utils/format.ts`
- Modify: `src/modules/leagues/matchday/screens/MatchdayScreen.tsx`
- Test: `src/modules/leagues/matchday/__tests__/format.test.ts`
- Test: `src/modules/leagues/matchday/__tests__/MatchdayScreen.test.tsx`

**Interfaces:**

- Consumes: first and last fixture ISO dates plus app locale.
- Produces: `formatDateRange(firstISO: string, lastISO: string, locale?: string): string | null`.

- [x] **Step 1: Write failing date-range tests**

```ts
expect(formatDateRange('2026-05-23T12:00:00Z', '2026-05-23T20:00:00Z', 'it')).toBe('23 maggio');
expect(formatDateRange('2026-05-23T12:00:00Z', '2026-05-25T20:00:00Z', 'it')).toBe(
  '23 – 25 maggio',
);
expect(formatDateRange('2026-04-30T12:00:00Z', '2026-05-02T20:00:00Z', 'it')).toBe(
  '30 aprile – 2 maggio',
);
expect(formatDateRange('invalid', '2026-05-02T20:00:00Z', 'it')).toBeNull();
```

Add a table for `en`, `de`, `fr`, `es`, and `pt` that checks full localized month names. Update the screen assertion:

```tsx
expect(getByText('11 – 13 luglio')).toBeTruthy();
expect(queryByText(/partite/i)).toBeNull();
```

- [x] **Step 2: Run Matchday tests and verify red**

Run:

```powershell
npx jest src/modules/leagues/matchday/__tests__/format.test.ts src/modules/leagues/matchday/__tests__/MatchdayScreen.test.tsx --runInBand
```

Expected: FAIL because `formatDateRange` does not exist and the subtitle includes abbreviated months and match count.

- [x] **Step 3: Implement the pure formatter**

```ts
export function formatDateRange(firstISO: string, lastISO: string, locale?: string): string | null {
  const normalizedLocale = normalizeLocale(locale);
  const first = new Date(firstISO);
  const last = new Date(lastISO);
  if (Number.isNaN(first.getTime()) || Number.isNaN(last.getTime())) return null;

  const sameDay =
    first.getFullYear() === last.getFullYear() &&
    first.getMonth() === last.getMonth() &&
    first.getDate() === last.getDate();
  const sameMonth =
    first.getFullYear() === last.getFullYear() && first.getMonth() === last.getMonth();
  const day = (date: Date) => date.toLocaleDateString(normalizedLocale, { day: 'numeric' });
  const dayMonth = (date: Date) =>
    date.toLocaleDateString(normalizedLocale, { day: 'numeric', month: 'long' });

  if (sameDay) return dayMonth(first);
  if (sameMonth) return `${day(first)} – ${dayMonth(last)}`;
  return `${dayMonth(first)} – ${dayMonth(last)}`;
}
```

Use the existing locale normalization helper in this file.

- [x] **Step 4: Replace subtitle assembly**

After sorting timestamps:

```tsx
return formatDateRange(
  new Date(firstTimestamp).toISOString(),
  new Date(lastTimestamp).toISOString(),
  locale,
);
```

Remove `matchesCount` from this subtitle only; do not remove match-count translations used elsewhere.

- [x] **Step 5: Run Matchday verification**

Run:

```powershell
npm run module:verify -- leagues-matchday
```

Expected: PASS.

- [x] **Step 6: Commit the Matchday task**

```powershell
git add src/modules/leagues/matchday
git commit -m "fix: simplify matchday date ranges"
```

---

### Task 10: Cross-Module Verification and Final Review

**Files:**

- Review: all files changed by Tasks 1–9
- Update: `docs/superpowers/plans/2026-07-27-league-surface-polish.md` checkboxes only after each step has actually completed

**Interfaces:**

- Consumes: all task deliverables.
- Produces: evidence that focused tests, module verification, type checking, linting, and scoped diff review pass.

- [x] **Step 1: Run every affected module gate**

```powershell
npm run module:verify -- homepage-account
npm run module:verify -- homepage-home
npm run module:verify -- leagues-research
npm run module:verify -- leagues-quotes
npm run module:verify -- leagues-standings
npm run module:verify -- leagues-statistics
npm run module:verify -- leagues-referee
npm run module:verify -- leagues-matchday
```

Expected: all commands exit 0.

- [x] **Step 2: Run shared header and route tests**

```powershell
npx jest src/app-lib/league/__tests__/LeagueHeader.test.tsx "app/league/[id]/(tabs)/__tests__/quotes.route.test.tsx" --runInBand
```

Expected: PASS.

- [x] **Step 3: Run repository static gates**

```powershell
npm run typecheck
npm run lint
```

Expected: both commands exit 0; any unrelated pre-existing failure is recorded with its exact file and command.

- [x] **Step 4: Review scope and unwanted artifacts**

```powershell
git status --short
git diff --check
git diff --stat HEAD
git diff HEAD -- src/app-lib/league src/modules/homepage/home src/modules/homepage/account src/modules/leagues app/league
```

Expected: only the approved implementation, its tests/translations, and this plan are changed; `.superdesign/` and `WINAI_FRONTEND_HANDOFF.md` remain untracked and untouched.

- [x] **Step 5: Commit verification bookkeeping if needed**

```powershell
git add docs/superpowers/plans/2026-07-27-league-surface-polish.md
git commit -m "docs: record league polish implementation plan"
```

Skip this commit only if the plan was already committed with its final checked state.
