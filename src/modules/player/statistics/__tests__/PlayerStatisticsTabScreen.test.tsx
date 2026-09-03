import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';
import * as flags from '@/core/flags/player';
import { baseTheme } from '@/core/theme/theme';

import { usePlayerShotHeatmap } from '../hooks/usePlayerShotHeatmap';
import { PlayerStatisticsTabScreen } from '../screens/PlayerStatisticsTabScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('d3-contour', () => ({
  contours: () => {
    const api = (_: unknown) => [];
    return Object.assign(api, {
      size: () => api,
      thresholds: () => api,
    });
  },
}));
jest.mock('../hooks/usePlayerStatistics', () => ({
  usePlayerStatistics: jest.fn(() => ({
    filter: 'all',
    per90: false,
    suffix: '_avg',
    row: { player_id: '1' },
    query: { isPending: false, isError: false },
    actions: { setFilter: jest.fn(), togglePer90: jest.fn() },
  })),
}));
jest.mock('../hooks/usePlayerShotHeatmap', () => ({
  usePlayerShotHeatmap: jest.fn(
    (_playerId: string, _competitionScope: unknown, options?: { enabled?: boolean }) => ({
      densityPoints: options?.enabled === false ? [] : [{ x: 10, y: 20, density: 1 }],
      maxDensity: options?.enabled === false ? 0 : 1,
      fieldWidth: 350,
      fieldHeight: 300,
      rawShots:
        options?.enabled === false
          ? []
          : [
              { playercoordinates_x: 10, playercoordinates_y: 20, shottype: 'shot' },
              { playercoordinates_x: 5, playercoordinates_y: 80, shottype: 'shot' },
            ],
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
    }),
  ),
}));
jest.mock('../hooks/usePlayerStatHighlights', () => ({
  usePlayerStatHighlights: jest.fn(() => ({
    highlightedKeys: new Set(),
    highlightRanks: new Map(),
    isLoading: false,
  })),
}));

describe('PlayerStatisticsTabScreen', () => {
  beforeEach(() => jest.clearAllMocks());

  it('renders empty state if disabled by flag', () => {
    jest.spyOn(flags, 'isPlayerStatisticsEnabled').mockReturnValue(false);
    render(
      <ThemeProvider theme={baseTheme}>
        <PlayerStatisticsTabScreen playerId="1" playerPositionName="Defender" />
      </ThemeProvider>,
    );
    expect(track).toHaveBeenCalledWith('Player.Statistics.Disabled');
  });

  it('renders table when enabled and data present', () => {
    jest.spyOn(flags, 'isPlayerStatisticsEnabled').mockReturnValue(true);
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlayerStatisticsTabScreen playerId="1" playerPositionName="Defender" />
      </ThemeProvider>,
    );
    expect(track).toHaveBeenCalledWith('Player.Statistics.Opened');
    expect(getByText('Tutte')).toBeTruthy();
    expect(getByText('Casa')).toBeTruthy();
    expect(getByText('Trasferta')).toBeTruthy();
    // assert section title is present (collapsed by default)
    expect(getByText('Offensiva')).toBeTruthy();
    expect(getByText('Heatmap Tiri')).toBeTruthy();
    expect(getByText('Sinistra')).toBeTruthy();
    expect(getByText('Centro')).toBeTruthy();
    expect(getByText('Destra')).toBeTruthy();
    expect(getByText('Dentro area')).toBeTruthy();
    expect(getByText('Fuori area')).toBeTruthy();
    expect(screen.getAllByText('50% (1/2)').length).toBe(2);
    expect(usePlayerShotHeatmap).toHaveBeenCalledWith('1', undefined, { enabled: true });
  });

  it('hides shot heatmap for goalkeepers', () => {
    jest.spyOn(flags, 'isPlayerStatisticsEnabled').mockReturnValue(true);
    const { queryByText } = render(
      <ThemeProvider theme={baseTheme}>
        <PlayerStatisticsTabScreen playerId="1" playerDetailedPositionName="Portiere" />
      </ThemeProvider>,
    );

    expect(queryByText('Heatmap Tiri')).toBeNull();
    expect(queryByText('Sinistra')).toBeNull();
    expect(queryByText('Dentro area')).toBeNull();
    expect(usePlayerShotHeatmap).toHaveBeenCalledWith('1', undefined, { enabled: false });
  });

  it.each(['Defender', 'Midfielder', 'Attacker'])(
    'does not expose goalkeeper-only defense metrics for %s',
    (position) => {
      jest.spyOn(flags, 'isPlayerStatisticsEnabled').mockReturnValue(true);
      const { getByLabelText, getByText, queryByText } = render(
        <ThemeProvider theme={baseTheme}>
          <PlayerStatisticsTabScreen playerId="1" playerPositionName={position} />
        </ThemeProvider>,
      );

      fireEvent.press(getByLabelText('Difesa'));
      expect(getByText('Intercetti')).toBeTruthy();
      expect(queryByText('Gol subiti')).toBeNull();
      expect(queryByText('Porta inviolata')).toBeNull();
    },
  );
});
