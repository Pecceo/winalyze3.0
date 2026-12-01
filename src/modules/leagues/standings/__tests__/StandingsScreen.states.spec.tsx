import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import type { useStandingsViews } from '../hooks/useStandingsViews';
import { formatFixtureDate, StandingsScreen } from '../screens/StandingsScreen';

const mockUseStandingsViews = jest.fn();
const mockTrack = jest.fn();
const mockPrefetch = jest.fn();

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));
jest.mock('../hooks/useStandingsViews', () => ({
  useStandingsViews: (...args: unknown[]) => mockUseStandingsViews(...args),
  buildFormScopeRows: (rows: unknown[]) => rows,
}));
jest.mock('@/src/core/flags', () => ({ isLeaguesStandingsEnabled: () => true }));
jest.mock('@/src/core/analytics', () => ({ track: (...args: unknown[]) => mockTrack(...args) }));
jest.mock('@/src/modules/team/overview/services/prefetch', () => ({
  prefetchTeamOverview: (...args: unknown[]) => mockPrefetch(...args),
}));

type HookState = ReturnType<typeof useStandingsViews>;

const teamRow: HookState['rows'][number] = {
  rowKey: 'stage-group-team-1',
  contextKey: 'stage-group',
  teamId: 't1',
  name: 'Team 1',
  logo: null,
  position: 1,
  providerPosition: 1,
  rankKind: 'provider',
  standingRuleId: null,
  ruleTypeId: null,
  form: null,
  formResults: [],
  formSample: 0,
  formPoints: null,
  played: 5,
  won: 3,
  draw: 1,
  lost: 1,
  goalsFor: 9,
  goalsAgainst: 4,
  goalDifference: 5,
  points: 10,
  formFixtures: [],
};
const context: HookState['contexts'][number] = {
  key: 'stage-group',
  stageId: '10',
  stageName: 'Stage',
  groupId: '20',
  groupName: 'Group A',
  rows: [],
};
const otherContext: HookState['contexts'][number] = {
  key: 'stage-group-b',
  stageId: '10',
  stageName: 'Stage',
  groupId: '21',
  groupName: 'Group B',
  rows: [],
};

function hookState(overrides: Partial<HookState> = {}): HookState {
  return {
    contexts: [context, otherContext],
    stageContexts: [context],
    selectedContext: context,
    setContext: jest.fn(),
    setStage: jest.fn(),
    view: 'general',
    setView: jest.fn(),
    sortColumn: 'position',
    sortDirection: 'asc',
    sortMode: 'default',
    setSort: jest.fn(),
    resetSort: jest.fn(),
    rows: [teamRow],
    state: 'available',
    generalState: 'available',
    isLoading: false,
    error: null,
    insufficientReason: null,
    refetch: jest.fn(),
    fixtureStats: null,
    comparableFormSample: false,
    viewStates: {
      general: 'available',
      home: 'available',
      away: 'available',
      form: 'insufficient',
    },
    ...overrides,
  } as HookState;
}

function renderScreen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } },
  });
  return render(
    <ThemeProvider theme={baseTheme}>
      <QueryClientProvider client={queryClient}>
        <StandingsScreen leagueId="league-1" seasonId="season-1" onNavigateTeam={mockNavigate} />
      </QueryClientProvider>
    </ThemeProvider>,
  );
}
const mockNavigate = jest.fn();

describe('StandingsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseStandingsViews.mockReturnValue(hookState());
  });

  it.each([
    ['it', 'ott'],
    ['en', 'oct'],
    ['de', 'okt'],
    ['es', 'oct'],
    ['fr', 'oct'],
    ['pt', 'out'],
  ] as const)('formats fixture months in the selected app language (%s)', (locale, month) => {
    expect(formatFixtureDate('2026-10-19T12:00:00.000Z', locale).toLocaleLowerCase()).toContain(
      month,
    );
    expect(formatFixtureDate('2026-10-19', locale).toLocaleLowerCase()).toContain(month);
  });

  it('renders the table and navigates to a team', () => {
    const { getByTestId } = renderScreen();
    expect(getByTestId('standings.page.scroll')).toBeTruthy();
    fireEvent.press(getByTestId('row-0'));
    expect(mockPrefetch).toHaveBeenCalled();
    expect(mockTrack).toHaveBeenCalledWith('Leagues.Standings.Navigate.Team', {
      leagueId: 'league-1',
      seasonId: 'season-1',
      teamId: 't1',
    });
    expect(mockNavigate).toHaveBeenCalledWith('t1');
  });

  it('renders localized group labels and restores standings order from the sort menu', () => {
    const state = hookState();
    mockUseStandingsViews.mockReturnValue(state);
    const { getByTestId, getByText, queryByTestId } = renderScreen();
    expect(getByText('Gruppo A')).toBeTruthy();
    fireEvent.press(getByTestId('standings.context.group'));
    fireEvent.press(getByTestId('standings.picker.option.stage-group-b'));
    expect(state.setContext).toHaveBeenCalledWith(otherContext);
    fireEvent.press(getByTestId('standings.sort.open'));
    expect(getByTestId('standings.picker.option.points')).toBeTruthy();
    expect(getByTestId('standings.picker.option.default')).toBeTruthy();
    expect(getByTestId('standings.picker.option.default').props.accessibilityState.checked).toBe(
      true,
    );
    expect(getByTestId('standings.picker.option.position').props.accessibilityState.checked).toBe(
      false,
    );
    expect(
      StyleSheet.flatten(getByTestId('standings.picker.option.default').props.style)
        .backgroundColor,
    ).toBe(baseTheme.colors.accentSoft);
    expect(getByTestId('standings.picker.option.default').props.accessibilityLabel).toBe(
      'Ordine classifica, crescente',
    );
    expect(getByText('Partite giocate')).toBeTruthy();
    expect(getByText('Ordine classifica')).toBeTruthy();
    expect(queryByTestId('standings.sort.reset')).toBeNull();
    fireEvent.press(getByTestId('standings.picker.option.default'));
    expect(state.resetSort).toHaveBeenCalled();
  });

  it('opens in simple mode and switches to complete standings without changing the view', () => {
    const { getByTestId, getByText, queryByTestId } = renderScreen();

    expect(getByText('Semplice')).toBeTruthy();
    expect(getByTestId('standings.header.points')).toBeTruthy();
    expect(queryByTestId('standings.header.goalsFor')).toBeNull();
    fireEvent.press(getByTestId('standings.mode.toggle'));
    expect(getByText('Completa')).toBeTruthy();
    expect(getByTestId('standings.header.goalsFor')).toBeTruthy();
    fireEvent.press(getByTestId('standings.mode.toggle'));
    expect(getByText('Semplice')).toBeTruthy();
    expect(getByTestId('standings.header.points')).toBeTruthy();
    expect(queryByTestId('standings.header.goalsFor')).toBeNull();
    expect(queryByTestId('standings.header.goalsAgainst')).toBeNull();
    expect(queryByTestId('standings.header.goalDifference')).toBeNull();
  });

  it('restores a hidden sort column when switching to simple standings', () => {
    const state = hookState({ sortColumn: 'goalsFor' });
    mockUseStandingsViews.mockReturnValue(state);
    const { getByTestId } = renderScreen();

    fireEvent.press(getByTestId('standings.mode.toggle'));
    fireEvent.press(getByTestId('standings.mode.toggle'));

    expect(state.resetSort).toHaveBeenCalled();
  });

  it('labels the default order as statistical outside the general standings', () => {
    mockUseStandingsViews.mockReturnValue(hookState({ view: 'home' }));
    const { getByTestId, getByText } = renderScreen();

    fireEvent.press(getByTestId('standings.sort.open'));

    expect(getByText('Ordine predefinito')).toBeTruthy();
  });

  it('shows the selected sort column and direction in the sort menu', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({ sortColumn: 'points', sortDirection: 'desc', sortMode: 'column' }),
    );
    const { getByTestId } = renderScreen();

    fireEvent.press(getByTestId('standings.sort.open'));

    expect(getByTestId('standings.picker.option.points').props.accessibilityState.checked).toBe(
      true,
    );
    expect(getByTestId('standings.picker.option.points').props.accessibilityLabel).toBe(
      'Punti, decrescente',
    );
  });

  it('keeps explicit ascending Position separate from the default order', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({ sortColumn: 'position', sortDirection: 'asc', sortMode: 'column' }),
    );
    const { getByTestId } = renderScreen();

    fireEvent.press(getByTestId('standings.sort.open'));

    expect(getByTestId('standings.picker.option.default').props.accessibilityState.checked).toBe(
      false,
    );
    expect(getByTestId('standings.picker.option.position').props.accessibilityState.checked).toBe(
      true,
    );
    expect(
      ['default', 'position', 'played', 'won', 'draw', 'lost', 'points'].filter(
        (key) =>
          getByTestId(`standings.picker.option.${key}`).props.accessibilityState.checked === true,
      ),
    ).toHaveLength(1);
  });

  it('shows the Form scope selector and hides sorting in Form', () => {
    mockUseStandingsViews.mockReturnValue(hookState({ view: 'form' }));
    const { getByTestId, getAllByText, queryByTestId } = renderScreen();

    expect(getByTestId('standings.form.scope')).toBeTruthy();
    expect(getByTestId('standings.form.scope.general')).toBeTruthy();
    expect(getByTestId('standings.form.scope.home')).toBeTruthy();
    expect(getByTestId('standings.form.scope.away')).toBeTruthy();
    expect(getAllByText('Generale').length).toBeGreaterThan(0);
    expect(getAllByText('In casa').length).toBeGreaterThan(0);
    expect(getAllByText('In trasferta').length).toBeGreaterThan(0);
    expect(queryByTestId('standings.sort.open')).toBeNull();

    const activeGeneralPill = StyleSheet.flatten(
      getByTestId('standings.form.scope.general.pill').props.style,
    );
    expect(activeGeneralPill.backgroundColor).toBe(baseTheme.colors.transparent);
    expect(activeGeneralPill.borderColor).toBe(baseTheme.colors.accent);
    expect(
      StyleSheet.flatten(getByTestId('standings.form.scope.general.label').props.style).color,
    ).toBe(baseTheme.colors.accent);

    expect(StyleSheet.flatten(getByTestId('standings.form.scope.home').props.style).minHeight).toBe(
      44,
    );
    expect(
      StyleSheet.flatten(getByTestId('standings.form.scope.home.pill').props.style).height,
    ).toBe(28);
    expect(
      StyleSheet.flatten(getByTestId('standings.form.scope.home.label').props.style).fontSize,
    ).toBeLessThan(Math.max(10, baseTheme.fontSizes.xs - 1));

    fireEvent.press(getByTestId('standings.form.scope.home'));
    expect(
      StyleSheet.flatten(getByTestId('standings.form.scope.home.pill').props.style).backgroundColor,
    ).toBe(baseTheme.colors.transparent);
    expect(
      StyleSheet.flatten(getByTestId('standings.form.scope.home.pill').props.style).borderColor,
    ).toBe(baseTheme.colors.accent);
  });

  it('uses compact matching chips for the table mode and sort controls', () => {
    const { getByTestId, getByText } = renderScreen();
    const modePill = StyleSheet.flatten(getByTestId('standings.mode.toggle.pill').props.style);
    const sortPill = StyleSheet.flatten(getByTestId('standings.sort.open.pill').props.style);

    expect(StyleSheet.flatten(getByTestId('standings.mode.toggle').props.style).minHeight).toBe(44);
    expect(modePill.height).toBe(28);
    expect(modePill.borderRadius).toBe(baseTheme.radius.pill);
    expect(modePill.backgroundColor).toBe(baseTheme.colors.transparent);
    expect(modePill.borderColor).toBe(baseTheme.colors.accent);
    expect(sortPill.height).toBe(modePill.height);
    expect(sortPill.borderRadius).toBe(modePill.borderRadius);
    expect(sortPill.backgroundColor).toBe(baseTheme.colors.transparent);

    fireEvent.press(getByTestId('standings.mode.toggle'));
    expect(getByText('Completa')).toBeTruthy();
    expect(
      StyleSheet.flatten(getByTestId('standings.mode.toggle.pill').props.style).borderColor,
    ).toBe(baseTheme.colors.accent);
  });

  it('marks a custom sort on the compact sort chip', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({ sortColumn: 'points', sortDirection: 'desc', sortMode: 'column' }),
    );
    const { getByTestId } = renderScreen();
    const pill = StyleSheet.flatten(getByTestId('standings.sort.open.pill').props.style);

    expect(pill.borderColor).toBe(baseTheme.colors.accent);
    expect(getByTestId('standings.sort.open').props.accessibilityLabel).toContain('Punti');
    expect(getByTestId('standings.sort.open').props.accessibilityLabel).toContain('decrescente');
  });

  it('does not show the removed statistical-rank notes in derived views', () => {
    mockUseStandingsViews.mockReturnValue(hookState({ view: 'home' }));
    const { queryByText, rerender } = renderScreen();
    expect(queryByText(/Rango statistico/i)).toBeNull();

    mockUseStandingsViews.mockReturnValue(hookState({ view: 'form' }));
    rerender(
      <ThemeProvider theme={baseTheme}>
        <QueryClientProvider
          client={
            new QueryClient({
              defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: Infinity } },
            })
          }
        >
          <StandingsScreen leagueId="league-1" seasonId="season-1" onNavigateTeam={mockNavigate} />
        </QueryClientProvider>
      </ThemeProvider>,
    );
    expect(queryByText(/Rango Forma/i)).toBeNull();
  });

  it('shows an explicit insufficient-data state', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({
        state: 'insufficient',
        rows: [],
        insufficientReason: 'unverified-form-sequence',
      }),
    );
    const { getByTestId } = renderScreen();
    expect(getByTestId('screen.league.standings.insufficient')).toBeTruthy();
  });

  it('includes home or away in the recent-match details', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({
        view: 'form',
        rows: [
          {
            ...teamRow,
            logo: 'https://example.com/team-1.png',
            form: 'W',
            formResults: ['W'],
            formFixtures: Array.from({ length: 5 }, (_, index) => ({
              fixtureId: `fixture-${index + 1}`,
              date: `2026-11-${String(19 - index).padStart(2, '0')}T12:00:00.000Z`,
              result: 'W' as const,
              opponentId: `t${index + 2}`,
              opponentName: `Team ${index + 2}`,
              opponentLogo: `https://example.com/team-${index + 2}.png`,
              score: index === 0 ? '2-0' : '1-0',
              venue: index === 0 ? ('home' as const) : ('away' as const),
              goalsFor: 2,
              goalsAgainst: 0,
            })),
          },
        ],
      }),
    );
    const { getAllByTestId, getByTestId, getByText, queryByTestId, queryByText } = renderScreen();

    fireEvent.press(getByTestId('standings.form.t1'));

    expect(getByTestId('standings.form.details.sheet')).toBeTruthy();
    expect(getAllByTestId(/^standings\.form\.details\.fixture\./)).toHaveLength(5);
    expect(getByTestId('standings.form.details.teamLogo')).toBeTruthy();
    expect(getAllByTestId(/^standings\.form\.details\.opponentLogo\./)).toHaveLength(5);
    expect(getByTestId('standings.form.details.fixture.fixture-1')).toBeTruthy();
    expect(getByText('Team 2')).toBeTruthy();
    expect(getByText(/Casa · 19 nov/i)).toBeTruthy();
    expect(queryByText(/Ultime 5|punteggio casa–trasferta/i)).toBeNull();
    expect(getByTestId('standings.form.details.score.fixture-1')).toHaveTextContent('2-0');
    expect(
      StyleSheet.flatten(getByTestId('standings.form.details.sheet').props.style).maxHeight,
    ).toBe('78%');
    expect(
      StyleSheet.flatten(getByTestId('standings.form.details.list').props.style).flexShrink,
    ).toBe(1);
    expect(
      StyleSheet.flatten(getByTestId('standings.form.details.list').props.style).flexGrow,
    ).toBe(0);

    fireEvent(getByTestId('standings.form.details.teamLogo'), 'error');
    fireEvent(getByTestId('standings.form.details.opponentLogo.fixture-1'), 'error');
    expect(getByTestId('standings.form.details.teamLogo.fallback')).toBeTruthy();
    expect(getByTestId('standings.form.details.opponentLogo.fixture-1.fallback')).toBeTruthy();

    fireEvent.press(getByTestId('standings.form.details.close'));
    expect(queryByTestId('standings.form.details.sheet')).toBeNull();
  });

  it('keeps the recent-match panel usable when team logos are missing', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({
        view: 'form',
        rows: [
          {
            ...teamRow,
            logo: null,
            form: 'W',
            formResults: ['W'],
            formFixtures: [
              {
                fixtureId: 'fixture-no-logos',
                date: '2026-11-19T12:00:00.000Z',
                result: 'W',
                opponentId: 't2',
                opponentName: 'Team 2',
                opponentLogo: null,
                score: '2-0',
                venue: 'home',
                goalsFor: 2,
                goalsAgainst: 0,
              },
            ],
          },
        ],
      }),
    );
    const { getByTestId } = renderScreen();

    fireEvent.press(getByTestId('standings.form.t1'));

    expect(getByTestId('standings.form.details.teamLogo.fallback')).toBeTruthy();
    expect(
      getByTestId('standings.form.details.opponentLogo.fixture-no-logos.fallback'),
    ).toBeTruthy();
    expect(getByTestId('standings.form.details.fixture.fixture-no-logos')).toBeTruthy();
  });

  it('opens the legend without the removed explanatory notes', () => {
    mockUseStandingsViews.mockReturnValue(
      hookState({
        rows: [
          { ...teamRow, standingRuleId: 'rule-180', ruleTypeId: 180 },
          { ...teamRow, rowKey: 'stage-group-team-2', teamId: 't2', ruleTypeId: null },
        ],
      }),
    );
    const { getByTestId, getByText, queryByTestId, queryByText } = renderScreen();

    fireEvent.press(getByTestId('standings.rules.toggle'));

    expect(getByText('UEFA Champions League')).toBeTruthy();
    expect(queryByTestId('standings.rules.unverified')).toBeNull();
    expect(queryByTestId('standings.rules.source-note')).toBeNull();
    expect(
      queryByText('Classifica del provider; non verificata in modo indipendente come ufficiale.'),
    ).toBeNull();
    expect(
      queryByText(
        'Le regole mostrate sono associate alla classifica del provider per questo contesto.',
      ),
    ).toBeNull();
    expect(
      queryByText(
        'I codici mancanti o non riconosciuti non vengono interpretati come assenza di qualificazione.',
      ),
    ).toBeNull();
  });
});
