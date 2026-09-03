// File: src/modules/leagues/statistics/__tests__/StatisticsScreen.spec.tsx
// Descrizione: Test screen statistiche (toggle, chips, leaderboard, banner parziale, regole coppa).

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';
import { StyleSheet } from 'react-native';

import { LeagueProvider } from '@/app-lib/league/LeagueContext';
import { track } from '@/core/analytics';
import { baseTheme } from '@/core/theme/theme';

import { StatisticsScreen } from '../screens/StatisticsScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../hooks/useLeagueStatistics', () => ({
  getPlayerCategories: jest.fn(),
  useLeagueStatistics: jest.fn(),
}));
jest.mock('../hooks/useLeagueTeamStatistics', () => ({
  getTeamCategories: jest.fn(),
  useLeagueTeamStatistics: jest.fn(),
}));

const useLeagueStatistics = jest.requireMock('../hooks/useLeagueStatistics')
  .useLeagueStatistics as jest.Mock;
const getPlayerCategories = jest.requireMock('../hooks/useLeagueStatistics')
  .getPlayerCategories as jest.Mock;
const useLeagueTeamStatistics = jest.requireMock('../hooks/useLeagueTeamStatistics')
  .useLeagueTeamStatistics as jest.Mock;
const getTeamCategories = jest.requireMock('../hooks/useLeagueTeamStatistics')
  .getTeamCategories as jest.Mock;

function buildPlayerState(overrides: Record<string, unknown> = {}) {
  return {
    data: {},
    fullData: {},
    loading: false,
    status: 'success',
    error: null,
    partialError: null,
    rawError: null,
    refresh: jest.fn(),
    retryCategory: jest.fn(),
    failedCategories: [],
    minMatchesBlockedCategories: [],
    minimumMatchesRequired: 3,
    ...overrides,
  };
}

function buildTeamState(overrides: Record<string, unknown> = {}) {
  return {
    data: {},
    fullData: {},
    loading: false,
    status: 'success',
    error: null,
    partialError: null,
    rawError: null,
    refresh: jest.fn(),
    retryCategory: jest.fn(),
    failedCategories: [],
    ...overrides,
  };
}

const teamStat = (id: string, name: string, value: number) => ({
  id,
  name,
  logo: `logo-${id}`,
  value,
});

function teamStats(count: number, prefix = 'Team') {
  return Array.from({ length: count }, (_, index) =>
    teamStat(`t${index + 1}`, `${prefix} ${index + 1}`, count - index),
  );
}

describe('StatisticsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getPlayerCategories.mockReturnValue([
      { title: 'Gol', field: 'total_goals', excludeGoalkeepers: false },
      { title: 'Assist', field: 'total_assists', excludeGoalkeepers: false },
    ]);
    getTeamCategories.mockReturnValue([
      { title: 'Miglior Attacco', field: 'best_attack' },
      { title: 'Tiri', field: 'shots' },
    ]);
    useLeagueStatistics.mockReturnValue(buildPlayerState());
    useLeagueTeamStatistics.mockReturnValue(buildTeamState());
  });

  it('renders loading state for the active mode', () => {
    useLeagueTeamStatistics.mockReturnValue(buildTeamState({ loading: true }));

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" seasonId={2026} />
      </ThemeProvider>,
    );

    expect(screen.getByText('Caricamento statistiche...')).toBeTruthy();
  });

  it('shows teams leaderboard by default and navigates to the team page', () => {
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        data: {
          best_attack: [teamStat('t1', 'Lazio', 62)],
          shots: [],
        },
        fullData: {
          best_attack: [
            teamStat('t1', 'Lazio', 62),
            teamStat('t2', 'Roma', 55),
            teamStat('t3', 'Inter', 51),
            teamStat('t4', 'Milan', 48),
          ],
          shots: [],
        },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" seasonId={2026} />
      </ThemeProvider>,
    );

    expect(useLeagueTeamStatistics).toHaveBeenCalledWith('L1', {
      seasonId: 2026,
      enabled: true,
    });
    expect(useLeagueStatistics).toHaveBeenCalledWith('L1', {
      seasonId: 2026,
      enabled: false,
      minMatches: 3,
      currentTeamOnly: true,
    });
    // chip categorie + podio + riga 4
    const categoryChip = screen.getByTestId('league.statistics.chip.best_attack');
    const modeChip = screen.getByTestId('league.statistics.viewMode.teams');
    expect(categoryChip).toBeTruthy();
    expect(StyleSheet.flatten(categoryChip.props.style).backgroundColor).toBe(
      baseTheme.colors.transparent,
    );
    expect(StyleSheet.flatten(modeChip.props.style).backgroundColor).toBe(
      baseTheme.colors.transparent,
    );
    expect(StyleSheet.flatten(screen.getByText('Miglior Attacco').props.style)).toMatchObject({
      fontFamily: baseTheme.fonts.bold,
      fontSize: Math.max(10, baseTheme.fontSizes.xs - 1),
    });
    expect(screen.getByTestId('league.statistics.podium.1')).toBeTruthy();
    expect(screen.getByText('Milan')).toBeTruthy();

    fireEvent.press(screen.getByTestId('league.statistics.podium.1'));
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Navigate.Team', {
      id: 't1',
      leagueId: 'L1',
      seasonId: 2026,
      mode: 'teams',
    });
    expect(router.push).toHaveBeenCalledWith('/team/t1');
  });

  it('changes category via chip and switches to players mode', () => {
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        data: { best_attack: [teamStat('t1', 'Lazio', 62)], shots: [] },
        fullData: {
          best_attack: [teamStat('t1', 'Lazio', 62)],
          shots: [teamStat('t9', 'Atalanta', 300)],
        },
      }),
    );
    const playerA = {
      id: 'p1',
      value: 10,
      name: 'Lautaro Martinez',
      display_name: 'Lautaro Martinez',
      country_id: null,
      photo: 'x',
      team_name: 'T',
      team_logo: 'l',
    };
    useLeagueStatistics.mockReturnValue(
      buildPlayerState({
        data: { total_goals: [playerA], total_assists: [] },
        fullData: { total_goals: [playerA], total_assists: [] },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByTestId('league.statistics.chip.shots'));
    expect(screen.getByText('Atalanta')).toBeTruthy();

    fireEvent.press(screen.getByTestId('league.statistics.viewMode.players'));
    expect(screen.getByText('L. Martinez')).toBeTruthy();

    fireEvent.press(screen.getByTestId('league.statistics.podium.1'));
    expect(router.push).toHaveBeenCalledWith('/player/p1');
  });

  it('renders the partial error banner for teams', () => {
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        status: 'partial-error',
        partialError: new Error('Alcune categorie non sono disponibili al momento'),
        data: {
          best_attack: [teamStat('t1', 'Lazio', 62)],
          shots: [],
        },
        fullData: { best_attack: [teamStat('t1', 'Lazio', 62)], shots: [] },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Alcune categorie non sono disponibili al momento')).toBeTruthy();
  });

  it('uses cup player rules for domestic_cup leagues', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <LeagueProvider
          value={{
            leagueId: 'L1',
            loading: false,
            error: null,
            leagueData: {
              id: 'L1',
              season: 2026,
              name: 'Coppa Italia',
              country: 'Italia',
              logo: null,
              countryFlag: null,
              subType: 'domestic_cup',
            },
          }}
        >
          <StatisticsScreen leagueId="L1" />
        </LeagueProvider>
      </ThemeProvider>,
    );

    expect(useLeagueStatistics).toHaveBeenCalledWith('L1', {
      seasonId: 2026,
      enabled: false,
      minMatches: 3,
      currentTeamOnly: false,
    });
  });

  it('uses a transparent, larger insufficient-sample card for player averages', () => {
    getPlayerCategories.mockReturnValue([
      { title: 'Valutazione', field: 'rating_avg', excludeGoalkeepers: false },
      { title: 'Gol', field: 'total_goals', excludeGoalkeepers: false },
    ]);
    useLeagueStatistics.mockReturnValue(
      buildPlayerState({
        data: {
          rating_avg: [],
          total_goals: [
            {
              id: 'p1',
              value: 1,
              name: 'Player 1',
              display_name: 'Player 1',
              country_id: null,
              photo: 'x',
              team_name: 'T',
              team_logo: 'l',
            },
          ],
        },
        fullData: {
          rating_avg: [],
          total_goals: [
            {
              id: 'p1',
              value: 1,
              name: 'Player 1',
              display_name: 'Player 1',
              country_id: null,
              photo: 'x',
              team_name: 'T',
              team_logo: 'l',
            },
          ],
        },
        minMatchesBlockedCategories: ['rating_avg'],
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByTestId('league.statistics.viewMode.players'));
    expect(
      StyleSheet.flatten(
        screen.getByTestId('league.statistics.leaderboard.players.rating_avg').props.style,
      ),
    ).toMatchObject({ backgroundColor: baseTheme.colors.transparent });
    expect(StyleSheet.flatten(screen.getByText('Statistiche in arrivo').props.style)).toMatchObject(
      {
        fontSize: baseTheme.fontSizes.md,
      },
    );
  });

  it.each([8, 10])('shows all %s available team results without a more action', (count) => {
    const list = teamStats(count);
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        data: { best_attack: list.slice(0, 3), shots: [] },
        fullData: { best_attack: list, shots: [] },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.getByText(`Team ${count}`)).toBeTruthy();
    expect(screen.queryByTestId('league.statistics.show-more')).toBeNull();
  });

  it('does not show a more action when a team category has no results', () => {
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        data: { best_attack: [], shots: [] },
        fullData: { best_attack: [], shots: [] },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.queryByTestId('league.statistics.show-more')).toBeNull();
  });

  it.each([11, 20])(
    'shows ten of %s team results first and expands locally without a new fetch',
    (count) => {
      const list = teamStats(count);
      const refresh = jest.fn();
      useLeagueTeamStatistics.mockReturnValue(
        buildTeamState({
          refresh,
          data: { best_attack: list.slice(0, 3), shots: [] },
          fullData: { best_attack: list, shots: [] },
        }),
      );

      render(
        <ThemeProvider theme={baseTheme}>
          <StatisticsScreen leagueId="L1" />
        </ThemeProvider>,
      );

      expect(screen.queryByText(`Team ${count}`)).toBeNull();
      expect(screen.getByTestId('league.statistics.show-more').props.accessibilityLabel).toBe(
        'Elenco Top 20',
      );
      fireEvent.press(screen.getByTestId('league.statistics.show-more'));
      expect(screen.getByText(`Team ${count}`)).toBeTruthy();
      expect(screen.queryByTestId('league.statistics.show-more')).toBeNull();
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('collapses an expanded team ranking when the category changes', () => {
    const bestAttack = teamStats(11, 'Attacco');
    const shots = teamStats(11, 'Tiri');
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        data: { best_attack: bestAttack.slice(0, 3), shots: shots.slice(0, 3) },
        fullData: { best_attack: bestAttack, shots },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByTestId('league.statistics.show-more'));
    expect(screen.getByText('Attacco 11')).toBeTruthy();
    fireEvent.press(screen.getByTestId('league.statistics.chip.shots'));
    expect(screen.queryByText('Tiri 11')).toBeNull();
    expect(screen.getByTestId('league.statistics.show-more')).toBeTruthy();
  });
});
