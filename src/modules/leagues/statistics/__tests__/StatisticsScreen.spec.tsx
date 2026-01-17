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

describe('StatisticsScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getCategories.mockReturnValue([
      { title: 'Gol', field: 'total_goals', excludeGoalkeepers: false },
      { title: 'Assist', field: 'total_assists', excludeGoalkeepers: false },
    ]);
  });

  it('renders loading state', () => {
    useLeagueStatistics.mockReturnValue({
      data: {},
      loading: true,
      error: false,
      refresh: jest.fn(),
      failedCategories: [],
    });
    useCategoryModal.mockReturnValue({
      open: false,
      title: '',
      data: [],
      field: null,
      onOpen: jest.fn(),
      onClose: jest.fn(),
    });

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Caricamento statistiche...')).toBeTruthy();
  });

  it('renders empty state', () => {
    useLeagueStatistics.mockReturnValue({
      data: {},
      loading: false,
      error: false,
      refresh: jest.fn(),
      failedCategories: [],
    });
    useCategoryModal.mockReturnValue({
      open: false,
      title: '',
      data: [],
      field: null,
      onOpen: jest.fn(),
      onClose: jest.fn(),
    });

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );
    expect(screen.getByText('Nessun dato disponibile')).toBeTruthy();
  });

  it('renders categories and navigates', () => {
    const onOpen = jest.fn();
    useLeagueStatistics.mockReturnValue({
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
      loading: false,
      error: false,
      refresh: jest.fn(),
      failedCategories: [],
    });
    useCategoryModal.mockReturnValue({
      open: false,
      title: '',
      data: [],
      field: null,
      onOpen,
      onClose: jest.fn(),
    });

    render(
      <ThemeProvider theme={baseTheme}>
        <StatisticsScreen leagueId="L1" />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByText('Mostra Altro'));
    expect(onOpen).toHaveBeenCalled();

    fireEvent.press(screen.getByText('A'));
    expect(track).toHaveBeenCalledWith('Leagues.Statistics.Navigate.Player', { id: 'p1' });
    expect(router.push).toHaveBeenCalledWith('/player/p1');
  });
});
