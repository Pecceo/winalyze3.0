/* eslint-disable @typescript-eslint/no-require-imports */
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import AnalysisRoute from '../analysis/index';
import CompareRoute from '../compare/index';
import OfficialsRoute from '../officials/index';

const mockUseLocalSearchParams = jest.fn();
const mockReplace = jest.fn();
const mockAnalysisScreen = jest.fn();
const mockCompareScreen = jest.fn();
const mockOfficialsScreen = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    replace: (href: string) => mockReplace(href),
  },
  useLocalSearchParams: () => mockUseLocalSearchParams(),
}));

jest.mock('@/core/theme', () => ({
  theme: {
    colors: {
      background: '#101010',
    },
  },
}));

jest.mock('@/shared/ui/states', () => {
  const React = require('react');
  const { Pressable, Text, View } = require('react-native');

  return {
    AppEmptyState: ({
      actionLabel,
      onAction,
      secondaryActionLabel,
      subtitle,
      title,
    }: {
      actionLabel?: string;
      onAction?: () => void;
      secondaryActionLabel?: string;
      subtitle?: string;
      title: string;
    }) => (
      <View testID="empty-state">
        <Text>{title}</Text>
        {subtitle ? <Text>{subtitle}</Text> : null}
        {actionLabel ? (
          <Pressable onPress={onAction}>
            <Text>{actionLabel}</Text>
          </Pressable>
        ) : null}
        {secondaryActionLabel ? <Text>{secondaryActionLabel}</Text> : null}
      </View>
    ),
  };
});

jest.mock('@/src/modules/match/upcoming/analysis', () => ({
  PreMatchAnalysisScreen: (props: unknown) => {
    mockAnalysisScreen(props);
    const { Text } = require('react-native');

    return <Text testID="analysis.screen">analysis</Text>;
  },
}));

jest.mock('@/modules/match/upcoming/compare', () => ({
  PreMatchCompareScreen: (props: unknown) => {
    mockCompareScreen(props);
    const { Text } = require('react-native');

    return <Text testID="compare.screen">compare</Text>;
  },
}));

jest.mock('@/modules/match/upcoming/officials', () => ({
  OfficialsTabScreen: (props: unknown) => {
    mockOfficialsScreen(props);
    const { Text } = require('react-native');

    return <Text testID="officials.screen">officials</Text>;
  },
}));

describe('pre-match standalone route recovery', () => {
  beforeEach(() => {
    mockReplace.mockClear();
    mockAnalysisScreen.mockClear();
    mockCompareScreen.mockClear();
    mockOfficialsScreen.mockClear();
  });

  it('keeps the analysis standalone route functional when params are complete', () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: '123',
      homeTeamId: '1',
      awayTeamId: '2',
      leagueId: '7',
      seasonId: '2026',
    });

    const { getByTestId } = render(<AnalysisRoute />);

    expect(getByTestId('analysis.screen')).toBeTruthy();
    expect(mockAnalysisScreen).toHaveBeenCalledWith(
      expect.objectContaining({ leagueId: '7', seasonId: '2026' }),
    );
  });

  it('passes season id through the compare standalone route when provided', () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: '456',
      homeTeamId: '1',
      awayTeamId: '2',
      leagueId: '7',
      seasonId: '2026',
    });

    const { getByTestId } = render(<CompareRoute />);

    expect(getByTestId('compare.screen')).toBeTruthy();
    expect(mockCompareScreen).toHaveBeenCalledWith(
      expect.objectContaining({ leagueId: '7', seasonId: '2026' }),
    );
  });

  it('renders a recovery state for analysis direct access without full context', () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: '123',
      homeTeamId: '1',
      leagueId: '7',
    });

    const { getByText, getByTestId } = render(<AnalysisRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Analisi pre-partita non disponibile')).toBeTruthy();

    fireEvent.press(getByText('Apri partita'));
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/match/[id]/compare',
      params: { id: '123' },
    });
  });

  it('renders a recovery state for compare direct access without full context', () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: '456',
      awayTeamId: '2',
      leagueId: '7',
    });

    const { getByText, getByTestId } = render(<CompareRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Confronto pre-partita non disponibile')).toBeTruthy();

    fireEvent.press(getByText('Apri partita'));
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/match/[id]/compare',
      params: { id: '456' },
    });
  });

  it('keeps the officials standalone route functional when params are complete', () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: '789',
      homeTeamId: '1',
      awayTeamId: '2',
      status: 'NS',
      seasonId: '2026',
    });

    const { getByTestId } = render(<OfficialsRoute />);

    expect(getByTestId('officials.screen')).toBeTruthy();
    expect(mockOfficialsScreen).toHaveBeenCalledWith(
      expect.objectContaining({
        matchData: expect.objectContaining({ season_id: '2026' }),
      }),
    );
  });

  it('renders a recovery state for officials direct access without full context', () => {
    mockUseLocalSearchParams.mockReturnValue({
      id: '789',
      homeTeamId: '1',
    });

    const { getByText, getByTestId } = render(<OfficialsRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Ufficiali pre-partita non disponibili')).toBeTruthy();

    fireEvent.press(getByText('Apri partita'));
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/match/[id]/compare',
      params: { id: '789' },
    });
  });
});
