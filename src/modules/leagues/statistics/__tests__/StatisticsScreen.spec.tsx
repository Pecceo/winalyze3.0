import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';

import { LeagueProvider } from '@/app-lib/league/LeagueContext';
import { track } from '@/core/analytics';
import { baseTheme } from '@/core/theme/theme';

import { StatisticsScreen } from '../screens/StatisticsScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../hooks/useCategoryModal', () => ({ useCategoryModal: jest.fn() }));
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
const useCategoryModal = jest.requireMock('../hooks/useCategoryModal')
  .useCategoryModal as jest.Mock;

function buildPlayerState(overrides: Record<string, unknown> = {}) {
  return {
    data: {},
    loading: false,
    status: 'success',
    error: null,
    partialError: null,
    rawError: null,
    refresh: jest.fn(),
    retryCategory: jest.fn(),
    failedCategories: [],
    minMatchesBlockedCategories: [],
    minimumMatchesRequired: 5,
    ...overrides,
  };
}

function buildTeamState(overrides: Record<string, unknown> = {}) {
  return {
    data: {},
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
    useCategoryModal.mockReturnValue({
      open: false,
      title: '',
      data: [],
      field: null,
      loading: false,
      onOpen: jest.fn(),
      onClose: jest.fn(),
    });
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

  it('shows teams by default and navigates to the team page', () => {
    const onOpen = jest.fn();
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        data: {
          best_attack: [{ id: 't1', name: 'Lazio', logo: 'logo', value: 62 }],
          shots: [],
        },
      }),
    );
    useCategoryModal.mockReturnValue({
      open: false,
      title: '',
      data: [],
      field: null,
      loading: false,
      onOpen,
      onClose: jest.fn(),
    });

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
      minMatches: 5,
      currentTeamOnly: true,
    });
    expect(screen.getByText('Miglior Attacco')).toBeTruthy();
    expect(screen.getByText('Lazio')).toBeTruthy();
    fireEvent.press(screen.getByText('Mostra Altro'));
    expect(onOpen).toHaveBeenCalledWith({ title: 'Miglior Attacco', field: 'best_attack' });

    fireEvent.press(screen.getByText('Lazio'));
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Navigate.Team', {
      id: 't1',
      leagueId: 'L1',
      seasonId: 2026,
      mode: 'teams',
    });
    expect(router.push).toHaveBeenCalledWith('/team/t1');
  });

  it('switches to players mode and navigates to the player page', () => {
    useLeagueStatistics.mockReturnValue(
      buildPlayerState({
        data: {
          total_goals: [
            {
              id: 'p1',
              value: 10,
              name: 'A',
              display_name: 'A',
              country_id: null,
              photo: 'x',
              team_name: 'T',
              team_logo: 'l',
            },
          ],
          total_assists: [],
        },
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByText('GIOCATORI'));

    expect(screen.getByText('Gol')).toBeTruthy();
    fireEvent.press(screen.getByText('A'));
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Navigate.Player', {
      id: 'p1',
      leagueId: 'L1',
      seasonId: null,
      mode: 'players',
    });
    expect(router.push).toHaveBeenCalledWith('/player/p1');
  });

  it('renders the partial error banner for teams', () => {
    useLeagueTeamStatistics.mockReturnValue(
      buildTeamState({
        status: 'partial-error',
        partialError: new Error('Alcune categorie non sono disponibili al momento'),
        data: {
          best_attack: [],
          shots: [],
        },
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
      minMatches: 1,
      currentTeamOnly: false,
    });
    expect(useCategoryModal).toHaveBeenCalledWith('L1', 'teams', {
      seasonId: 2026,
      minMatches: 1,
      currentTeamOnly: false,
    });
  });
});
