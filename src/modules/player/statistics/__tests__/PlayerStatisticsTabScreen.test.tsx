import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';
import * as flags from '@/core/flags/player';
import { baseTheme } from '@/core/theme/theme';

import { PlayerStatisticsTabScreen } from '../screens/PlayerStatisticsTabScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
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
        <PlayerStatisticsTabScreen playerId="1" playerPositionName="Goalkeeper" />
      </ThemeProvider>,
    );
    expect(track).toHaveBeenCalledWith('Player.Statistics.Opened');
    // assert section title is present (collapsed by default)
    expect(getByText('Offensiva')).toBeTruthy();
  });
});
