// File: src/modules/match/upcoming/combined-formations/__tests__/screen.CombinedFormationsScreen.test.tsx
// Descrizione: Test screen CombinedFormationsScreen.
// Responsabilita: Verificare feature flag, stati query e wiring props principali.

import { render } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';
import { isMatchPreMatchCombinedFormationsEnabled } from '@/core/flags';

import { ControlCard, Field, LoadingState } from '../../combined-formations/components';
import { useCombinedFormations } from '../../combined-formations/hooks/useCombinedFormations';
import { CombinedFormationsScreen } from '../../combined-formations/screen/CombinedFormationsScreen';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/flags', () => ({
  isMatchPreMatchCombinedFormationsEnabled: jest.fn(),
}));

jest.mock('../../combined-formations/hooks/useCombinedFormations', () => ({
  useCombinedFormations: jest.fn(),
}));

jest.mock('../../combined-formations/components', () => ({
  Field: jest.fn(() => null),
  ControlCard: jest.fn(() => null),
  LoadingState: jest.fn(() => null),
}));

describe('CombinedFormationsScreen', () => {
  const flagMock = isMatchPreMatchCombinedFormationsEnabled as jest.Mock;
  const hookMock = useCombinedFormations as jest.Mock;
  const trackMock = track as jest.Mock;
  const fieldMock = Field as unknown as jest.Mock;
  const controlCardMock = ControlCard as unknown as jest.Mock;
  const loadingStateMock = LoadingState as unknown as jest.Mock;

  const baseHookResult = {
    loading: false,
    error: null,
    homePlayers: [],
    awayPlayers: [],
    homeFormation: '4-3-3',
    awayFormation: '3-5-2',
    onPlayerPress: jest.fn(),
    selectedPlayer: null,
    activeStatType: 'FALLI_FATTI' as const,
    setActiveStatType: jest.fn(),
    isX90Mode: false,
    setIsX90Mode: jest.fn(),
    nearbyPlayers: [],
    getPlayerPosition: jest.fn(() => ({ x: 0.5, y: 0.5 })),
    getStatValue: jest.fn(() => 0),
    getOpponentStatValue: jest.fn(() => 0),
    hasData: true,
    hasStatsData: true,
    isEmpty: false,
    statsReady: true,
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
    expect(controlCardMock).not.toHaveBeenCalled();
  });

  test('renders content and resolves logo fallback priority', () => {
    hookMock.mockReturnValue({ ...baseHookResult, hasStatsData: false, statsReady: false });
    const { getByText } = render(<CombinedFormationsScreen matchData={matchData} />);

    expect(
      getByText('Statistiche limitate: alcuni valori potrebbero non essere disponibili.'),
    ).toBeTruthy();
    expect(fieldMock).toHaveBeenCalledWith(
      expect.objectContaining({
        homeTeamLogo: 'home-image-path',
        awayTeamLogo: 'away-image-path',
      }),
      undefined,
    );
    expect(controlCardMock).toHaveBeenCalled();
  });

  test('tracks screen opened event on mount', () => {
    render(<CombinedFormationsScreen matchData={matchData} />);
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Combined.Opened', { matchId: 99 });
  });
});
