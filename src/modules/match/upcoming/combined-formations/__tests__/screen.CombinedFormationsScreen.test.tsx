// File: src/modules/match/upcoming/combined-formations/__tests__/screen.CombinedFormationsScreen.test.tsx
// Descrizione: Test screen Duelli (CombinedFormationsScreen).
// Responsabilità: Feature flag, stati query, wiring componenti e analytics.

import { render } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';
import { isMatchPreMatchCombinedFormationsEnabled } from '@/core/flags';

import {
  Field,
  LoadingState,
  MetricPills,
  PlayerPropPanel,
  RefereeCard,
  TopAngles,
} from '../components';
import { useCombinedFormations } from '../hooks/useCombinedFormations';
import { CombinedFormationsScreen } from '../screen/CombinedFormationsScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({
  isMatchPreMatchCombinedFormationsEnabled: jest.fn(),
}));
jest.mock('../hooks/useCombinedFormations', () => ({
  useCombinedFormations: jest.fn(),
}));
jest.mock('../components', () => ({
  Field: jest.fn(() => null),
  LoadingState: jest.fn(() => null),
  MetricPills: jest.fn(() => null),
  PlayerPropPanel: jest.fn(() => null),
  RefereeCard: jest.fn(() => null),
  TopAngles: jest.fn(() => null),
}));

describe('CombinedFormationsScreen (Duelli)', () => {
  const flagMock = isMatchPreMatchCombinedFormationsEnabled as jest.Mock;
  const hookMock = useCombinedFormations as jest.Mock;
  const trackMock = track as jest.Mock;
  const fieldMock = Field as unknown as jest.Mock;
  const loadingStateMock = LoadingState as unknown as jest.Mock;
  const metricPillsMock = MetricPills as unknown as jest.Mock;
  const panelMock = PlayerPropPanel as unknown as jest.Mock;
  const refereeCardMock = RefereeCard as unknown as jest.Mock;
  const topAnglesMock = TopAngles as unknown as jest.Mock;

  const baseHookResult = {
    loading: false,
    error: null,
    hasData: true,
    isEmpty: false,
    statsReady: true,
    hasStatsData: true,
    lineupStatus: 'probable',
    source: 'lineups',
    homePlayers: [],
    awayPlayers: [],
    homeFormation: '4-3-3',
    awayFormation: '3-5-2',
    activeMetric: 'FALLI_FATTI' as const,
    setActiveMetric: jest.fn(),
    selectedPlayer: null,
    setSelectedPlayer: jest.fn(),
    onPlayerPress: jest.fn(),
    selectPlayerById: jest.fn(),
    nearbyPlayers: [],
    getPlayerPosition: jest.fn(() => ({ x: 0.5, y: 0.5 })),
    selectedProps: null,
    selectedDuels: [],
    selectedPositionGroup: null,
    referee: null,
    angles: [],
    refetch: jest.fn(),
  };

  const matchData = {
    id: 99,
    home_team_id: 'H',
    away_team_id: 'A',
    home_team: { logo: null, image_path: 'home-image-path' },
    away_team: { logo: null, image_path: 'away-image-path' },
    home_team_logo: 'home-fallback-logo',
    away_team_logo: 'away-fallback-logo',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    flagMock.mockReturnValue(true);
    hookMock.mockReturnValue(baseHookResult);
  });

  test('shows disabled state when feature flag is off', () => {
    flagMock.mockReturnValue(false);
    const { getByText } = render(<CombinedFormationsScreen matchData={matchData} />);
    expect(getByText(/Funzionalit.*disabilitata/i)).toBeTruthy();
  });

  test('shows loading state through QueryState', () => {
    hookMock.mockReturnValue({ ...baseHookResult, loading: true });
    render(<CombinedFormationsScreen matchData={matchData} />);
    expect(loadingStateMock).toHaveBeenCalled();
    expect(fieldMock).not.toHaveBeenCalled();
  });

  test('renders content: pills, referee, field (logo fallback), hint and angles', () => {
    const { getByText } = render(<CombinedFormationsScreen matchData={matchData} />);
    expect(metricPillsMock).toHaveBeenCalled();
    expect(refereeCardMock).toHaveBeenCalled();
    expect(topAnglesMock).toHaveBeenCalled();
    expect(fieldMock).toHaveBeenCalledWith(
      expect.objectContaining({
        homeTeamLogo: 'home-image-path',
        awayTeamLogo: 'away-image-path',
      }),
      undefined,
    );
    // titolo stato + hint selezione
    expect(getByText('Probabili formazioni')).toBeTruthy();
    expect(getByText(/Tocca un giocatore/)).toBeTruthy();
    expect(panelMock).not.toHaveBeenCalled();
  });

  test('renders player panel when a player is selected', () => {
    hookMock.mockReturnValue({
      ...baseHookResult,
      selectedPlayer: { id: 1, name: 'P1', row: 3, col: 1, team_id: 'H' },
      selectedProps: {
        lambdaMatch: 1.5,
        per90: 1.4,
        expMinutes: 85,
        p1plus: 0.7,
        p2plus: 0.4,
        p3plus: 0.15,
        pCard: 0.2,
        hit2plus: { hits: 5, total: 10 },
        hitCard: { hits: 1, total: 10 },
        sparkline: [],
        matchupMultiplier: 1,
        sampleMatches: 10,
      },
      selectedPositionGroup: 'MID',
    });
    const { queryByText } = render(<CombinedFormationsScreen matchData={matchData} />);
    expect(panelMock).toHaveBeenCalledWith(
      expect.objectContaining({ side: 'home', metric: 'FALLI_FATTI' }),
      undefined,
    );
    expect(queryByText(/Tocca un giocatore/)).toBeNull();
  });

  test('angle tap selects the player and tracks', () => {
    let capturedOnAnglePress: ((id: string) => void) | undefined;
    topAnglesMock.mockImplementation((props: { onAnglePress?: (id: string) => void }) => {
      capturedOnAnglePress = props.onAnglePress;
      return null;
    });
    const selectPlayerById = jest.fn();
    hookMock.mockReturnValue({ ...baseHookResult, selectPlayerById });

    render(<CombinedFormationsScreen matchData={matchData} />);
    expect(capturedOnAnglePress).toBeTruthy();
    capturedOnAnglePress?.('42');
    expect(selectPlayerById).toHaveBeenCalledWith('42');
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Combined.Angle.Pressed', {
      matchId: 99,
      playerId: '42',
    });
  });

  test('tracks screen opened event on mount', () => {
    render(<CombinedFormationsScreen matchData={matchData} />);
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Combined.Opened', { matchId: 99 });
  });
});
