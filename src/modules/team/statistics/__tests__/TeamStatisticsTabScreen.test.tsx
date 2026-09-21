import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { useShotHeatmap } from '../hooks/useShotHeatmap';
import { useTeamStatistics } from '../hooks/useTeamStatistics';
import { TeamStatisticsTabScreen } from '../screens/TeamStatisticsTabScreen';

jest.mock('d3-contour', () => ({
  contours: () => {
    const api = (_: unknown) => [];
    return Object.assign(api, {
      size: () => api,
      thresholds: () => api,
    });
  },
}));

jest.mock('@/core/i18n', () => ({
  __esModule: true,
  t: (_k: string, fallback?: string) => fallback ?? '',
}));

jest.mock('../hooks/useTeamStatistics', () => ({
  useTeamStatistics: jest.fn(),
}));

jest.mock('../hooks/useShotHeatmap', () => ({
  useShotHeatmap: jest.fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(() => ({ data: [] })),
}));

describe('TeamStatisticsTabScreen', () => {
  it('renders heatmap summary blocks', () => {
    (useTeamStatistics as jest.Mock).mockReturnValue({
      filter: 'all',
      setFilter: jest.fn(),
      data: { avg_possession: 50, matches_played: 3 },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });

    (useShotHeatmap as jest.Mock).mockReturnValue({
      densityPoints: [{ x: 10, y: 20, density: 1 }],
      maxDensity: 1,
      fieldWidth: 350,
      fieldHeight: 300,
      rawShots: [
        { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'A' },
        { playercoordinates_x: 5, playercoordinates_y: 80, shottype: 'B' },
      ],
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    render(
      <ThemeProvider theme={baseTheme}>
        <TeamStatisticsTabScreen
          teamId="1"
          competitionScope={{
            mode: 'single',
            pairs: [{ leagueId: 10, seasonId: 2024 }],
            cacheKey: 'single:10:2024',
          }}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Shotmap tiri effettuati')).toBeTruthy();
    expect(screen.getByTestId('team.statistics.shotmap.mode.scroll')).toBeTruthy();
    expect(screen.getByTestId('team.statistics.shotmap.view.scroll')).toBeTruthy();
    expect(screen.getByText('Effettuati')).toBeTruthy();
    expect(screen.getByText('Subiti')).toBeTruthy();
    expect(screen.getByTestId('team.statistics.shotmap.mode.for').props.accessibilityState).toEqual(
      {
        selected: true,
        disabled: false,
      },
    );
    expect(screen.getByText('Sinistra')).toBeTruthy();
    expect(screen.getByText('Centro')).toBeTruthy();
    expect(screen.getByText('Destra')).toBeTruthy();
    expect(screen.getByText('Dentro area')).toBeTruthy();
    expect(screen.getByText('Fuori area')).toBeTruthy();
    expect(screen.getAllByText('50%').length).toBe(2);
    expect(screen.getAllByText('0%').length).toBe(2);
    expect(useShotHeatmap).toHaveBeenLastCalledWith(
      '1',
      {
        mode: 'single',
        pairs: [{ leagueId: 10, seasonId: 2024 }],
        cacheKey: 'single:10:2024',
      },
      'for',
    );

    fireEvent.press(screen.getByTestId('team.statistics.shotmap.mode.against'));

    expect(useShotHeatmap).toHaveBeenLastCalledWith(
      '1',
      {
        mode: 'single',
        pairs: [{ leagueId: 10, seasonId: 2024 }],
        cacheKey: 'single:10:2024',
      },
      'against',
    );
  });

  it('keeps the screen available but gates the statistics table below three played matches', () => {
    (useTeamStatistics as jest.Mock).mockReturnValue({
      filter: 'all',
      setFilter: jest.fn(),
      data: { avg_possession: 50, matches_played: 2 },
      isLoading: false,
      error: null,
      refetch: jest.fn(),
    });
    (useShotHeatmap as jest.Mock).mockReturnValue({
      densityPoints: [],
      maxDensity: 0,
      fieldWidth: 350,
      fieldHeight: 300,
      rawShots: [],
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    });

    render(
      <ThemeProvider theme={baseTheme}>
        <TeamStatisticsTabScreen teamId="1" />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('team.statistics.stats.gated')).toBeTruthy();
    expect(screen.getByText(/almeno 3 partite giocate/i)).toBeTruthy();
    expect(screen.getByText('Shotmap tiri effettuati')).toBeTruthy();
  });
});
