import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';

import { track } from '@/core/analytics';
import { baseTheme } from '@/core/theme/theme';

import { StatisticsScreen } from '../screens/StatisticsScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('../hooks/useCategoryModal', () => ({ useCategoryModal: jest.fn() }));
jest.mock('../hooks/useLeagueStatistics', () => {
  return {
    getCategories: jest.fn().mockReturnValue([
      { title: 'Gol', field: 'total_goals', excludeGoalkeepers: false },
      { title: 'Assist', field: 'total_assists', excludeGoalkeepers: false },
    ]),
    useLeagueStatistics: jest.fn(),
  };
});

const useLeagueStatistics = jest.requireMock('../hooks/useLeagueStatistics')
  .useLeagueStatistics as jest.Mock;
const getCategories = jest.requireMock('../hooks/useLeagueStatistics').getCategories as jest.Mock;
const useCategoryModal = jest.requireMock('../hooks/useCategoryModal')
  .useCategoryModal as jest.Mock;

function buildHookState(overrides: Record<string, unknown> = {}) {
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

describe('StatisticsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getCategories.mockReturnValue([
      { title: 'Gol', field: 'total_goals', excludeGoalkeepers: false },
      { title: 'Assist', field: 'total_assists', excludeGoalkeepers: false },
    ]);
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

  it('renders loading state', () => {
    useLeagueStatistics.mockReturnValue(buildHookState({ loading: true }));

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Caricamento statistiche...')).toBeTruthy();
  });

  it('renders the minimum matches empty state when categories are blocked early in the season', () => {
    useLeagueStatistics.mockReturnValue(
      buildHookState({
        data: { total_goals: [], total_assists: [] },
        minMatchesBlockedCategories: ['rating_avg'],
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Statistiche in arrivo')).toBeTruthy();
    expect(
      screen.getByText(
        'Le classifiche per media vengono mostrate solo dopo almeno 5 presenze con la squadra. A inizio campionato possono restare temporaneamente vuote.',
      ),
    ).toBeTruthy();
  });

  it('renders the full error state', () => {
    useLeagueStatistics.mockReturnValue(
      buildHookState({
        status: 'full-error',
        error: new Error('Boom'),
      }),
    );

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Boom')).toBeTruthy();
  });

  it('renders categories, partial error banner, and navigates to player details', () => {
    const onOpen = jest.fn();
    useLeagueStatistics.mockReturnValue(
      buildHookState({
        status: 'partial-error',
        partialError: new Error('Alcune categorie non sono disponibili al momento'),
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
        failedCategories: ['total_assists'],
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
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Alcune categorie non sono disponibili al momento')).toBeTruthy();
    fireEvent.press(screen.getByText('Mostra Altro'));
    expect(onOpen).toHaveBeenCalled();

    fireEvent.press(screen.getByText('A'));
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Navigate.Player', { id: 'p1' });
    expect(router.push).toHaveBeenCalledWith('/player/p1');
  });
});
