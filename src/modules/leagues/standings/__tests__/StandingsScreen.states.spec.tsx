import { ThemeProvider } from '@shopify/restyle';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import type { useStandingsViews } from '../hooks/useStandingsViews';
import { StandingsScreen } from '../screens/StandingsScreen';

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

    fireEvent.press(getByTestId('standings.form.scope.home'));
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
            form: 'W',
            formResults: ['W'],
            formFixtures: [
              {
                fixtureId: 'fixture-1',
                date: '2026-11-19T12:00:00.000Z',
                result: 'W',
                opponentId: 't2',
                opponentName: 'Team 2',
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
    const { getByTestId, getByText } = renderScreen();

    fireEvent.press(getByTestId('standings.form.t1'));

    expect(getByText('W · Team 2 · 2-0 · Casa')).toBeTruthy();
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
