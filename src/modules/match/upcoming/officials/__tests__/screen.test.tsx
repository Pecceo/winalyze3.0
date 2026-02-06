import { fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';
import React from 'react';
import { Pressable as MockPressable, Text as MockText } from 'react-native';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import { OfficialsTabScreen } from '../screen/OfficialsTabScreen';

const mockIsEnabled = jest.fn();
const mockUseOfficialFormations = jest.fn();
const mockUseUnavailablePlayers = jest.fn();

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('@/core/flags', () => ({
  isMatchPreMatchOfficialsEnabled: () => mockIsEnabled(),
}));
jest.mock('../i18n/register', () => ({
  of: (_k: string, d: string) => d,
  registerOfficialsI18n: jest.fn(),
}));
jest.mock('../hooks/useOfficialFormations', () => ({
  useOfficialFormations: (params: unknown) => mockUseOfficialFormations(params),
}));
jest.mock('../hooks/useUnavailablePlayers', () => ({
  useUnavailablePlayers: (params: unknown) => mockUseUnavailablePlayers(params),
}));
jest.mock('../components/LoadingState', () => ({
  LoadingState: ({ message }: { message: string }) => <MockText>{message}</MockText>,
}));
jest.mock('../components/OfficialFormationsCard', () => ({
  OfficialFormationsCard: ({ onPlayerPress }: { onPlayerPress: (id: string) => void }) => (
    <MockPressable testID="official-card" onPress={() => onPlayerPress('42')}>
      <MockText accessibilityLabel="official-card-label" />
    </MockPressable>
  ),
}));
jest.mock('../components/UnavailablePlayersCard', () => ({
  UnavailablePlayersCard: () => <MockText accessibilityLabel="unavailable-card-label" />,
}));
jest.mock('@/shared/ui/states', () => ({
  AppEmptyState: ({ title }: { title: string }) => <MockText>{title}</MockText>,
  AppErrorState: ({
    title,
    onRetry,
    retryLabel,
  }: {
    title: string;
    onRetry?: () => void;
    retryLabel?: string;
  }) => (
    <>
      <MockText>{title}</MockText>
      {onRetry ? (
        <MockPressable onPress={onRetry}>
          <MockText>{retryLabel ?? 'retry'}</MockText>
        </MockPressable>
      ) : null}
    </>
  ),
  QueryState: ({
    isLoading,
    error,
    isEmpty,
    renderLoading,
    renderError,
    renderEmpty,
    children,
  }: {
    isLoading: boolean;
    error: Error | null;
    isEmpty: boolean;
    renderLoading: () => React.ReactNode;
    renderError: () => React.ReactNode;
    renderEmpty: () => React.ReactNode;
    children: React.ReactNode;
  }) => {
    if (isLoading) return <>{renderLoading()}</>;
    if (error) return <>{renderError()}</>;
    if (isEmpty) return <>{renderEmpty()}</>;
    return <>{children}</>;
  },
}));

describe('OfficialsTabScreen', () => {
  const trackMock = track as unknown as jest.Mock;
  const pushMock = router.push as unknown as jest.Mock;
  const infoMock = logger.info as unknown as jest.Mock;

  const baseMatchData = {
    id: 11,
    status: 'NS',
    home_team_id: 100,
    away_team_id: 200,
    home_team: { logo: 'home-logo' },
    away_team: { logo: 'away-logo' },
  } as const;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsEnabled.mockReturnValue(true);
    mockUseOfficialFormations.mockReturnValue({
      loading: false,
      error: null,
      isOfficialLineup: true,
      hasData: true,
      isEmpty: false,
      homePlayers: [{ id: 'h1' }],
      awayPlayers: [{ id: 'a1' }],
      homeFormation: '4-3-3',
      awayFormation: '3-5-2',
      refetch: jest.fn(),
    });
    mockUseUnavailablePlayers.mockReturnValue({
      loading: false,
      error: null,
      hasData: true,
      isEmpty: false,
      home: [{ player: { id: 'h1' } }],
      away: [{ player: { id: 'a1' } }],
      refetch: jest.fn(),
    });
  });

  it('renderizza empty state quando il flag modulo e disabilitato', () => {
    mockIsEnabled.mockReturnValue(false);
    const { getByText } = render(<OfficialsTabScreen matchData={baseMatchData} />);

    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
    expect(infoMock).toHaveBeenCalledWith('Officials.Disabled');
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Officials.Disabled', { matchId: 11 });
  });

  it('renderizza card e gestisce press su player', () => {
    const { getByTestId, getByLabelText } = render(
      <OfficialsTabScreen matchData={baseMatchData} />,
    );

    expect(getByTestId('official-card')).toBeTruthy();
    expect(getByLabelText('unavailable-card-label')).toBeTruthy();

    fireEvent.press(getByTestId('official-card'));

    expect(pushMock).toHaveBeenCalledWith('/player/42');
    expect(trackMock).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Player.Pressed',
      expect.objectContaining({ matchId: 11, playerId: '42', isFT: false }),
    );
    expect(trackMock).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Opened',
      expect.objectContaining({ matchId: 11, homeTeamId: 100, awayTeamId: 200 }),
    );
    expect(trackMock).toHaveBeenCalledWith(
      'Match.PreMatch.Officials.Rendered',
      expect.objectContaining({ matchId: 11 }),
    );
  });

  it('gestisce retry quando c e errore bloccante formazioni', () => {
    const refetchFormations = jest.fn();
    const refetchUnavailable = jest.fn();
    mockUseOfficialFormations.mockReturnValue({
      loading: false,
      error: 'fatal',
      isOfficialLineup: false,
      hasData: false,
      isEmpty: true,
      homePlayers: [],
      awayPlayers: [],
      homeFormation: '',
      awayFormation: '',
      refetch: refetchFormations,
    });
    mockUseUnavailablePlayers.mockReturnValue({
      loading: false,
      error: 'non-blocking',
      hasData: false,
      isEmpty: true,
      home: [],
      away: [],
      refetch: refetchUnavailable,
    });

    const { getByText } = render(<OfficialsTabScreen matchData={baseMatchData} />);
    fireEvent.press(getByText('Riprova'));

    expect(refetchFormations).toHaveBeenCalledTimes(1);
    expect(refetchUnavailable).toHaveBeenCalledTimes(1);
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Officials.Retry', { matchId: 11 });
  });
});
