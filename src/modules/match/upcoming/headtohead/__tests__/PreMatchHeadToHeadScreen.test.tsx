// File: src/modules/match/upcoming/headtohead/__tests__/PreMatchHeadToHeadScreen.test.tsx
// Descrizione: Test dello screen del testa a testa.
// Responsabilita: Verificare flag, stati di caricamento ed errore, prima sfida e scelta della vista.
// Utilizzo: Regressione principale sugli stati limite del modulo.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

jest.mock('@/core/flags', () => ({
  isMatchPreMatchClassicMarketsEnabled: jest.fn(() => true),
  isMatchPreMatchHeadToHeadEnabled: jest.fn(() => true),
}));
jest.mock('../hooks/useHeadToHead', () => ({
  useHeadToHead: jest.fn(),
}));

import {
  isMatchPreMatchClassicMarketsEnabled,
  isMatchPreMatchHeadToHeadEnabled,
} from '@/core/flags';

import { useHeadToHead } from '../hooks/useHeadToHead';
import { PreMatchHeadToHeadScreen } from '../screens/PreMatchHeadToHeadScreen';

const flagMock = isMatchPreMatchHeadToHeadEnabled as jest.Mock;
const classicFlagMock = isMatchPreMatchClassicMarketsEnabled as jest.Mock;
const hookMock = useHeadToHead as jest.Mock;

const props = {
  homeTeamId: '10',
  awayTeamId: '20',
  homeTeam: { name: 'Real', logo: '' },
  awayTeam: { name: 'Villarreal', logo: '' },
};

const modelWith = (meetingCount: number) => ({
  orientation: { homeTeamId: 10, awayTeamId: 20 },
  meetings: Array.from({ length: meetingCount }, (_, index) => ({
    fixtureId: index + 1,
    date: '2025-10-04T00:00:00Z',
    leagueId: 564,
    leagueName: 'La Liga',
    seasonName: '2025/2026',
    homeTeamId: 10,
    awayTeamId: 20,
    scoreHome: 2,
    scoreAway: 1,
    htHome: 1,
    htAway: 0,
    stats: null,
    goals: null,
    continuity: null,
  })),
  homeBaseline: [],
  awayBaseline: [],
});

beforeEach(() => {
  jest.clearAllMocks();
  flagMock.mockReturnValue(true);
  hookMock.mockReturnValue({
    model: modelWith(4),
    isLoading: false,
    isError: false,
    error: null,
    rivalry: { status: 'unknown' },
  });
});

describe('<PreMatchHeadToHeadScreen />', () => {
  it('mostra lo stato disabilitato quando il flag e spento', () => {
    flagMock.mockReturnValue(false);
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.disabled')).toBeTruthy();
  });

  it('mostra il caricamento', () => {
    hookMock.mockReturnValue({ model: null, isLoading: true, isError: false, error: null });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.loading')).toBeTruthy();
  });

  it('mostra l errore', () => {
    hookMock.mockReturnValue({
      model: null,
      isLoading: false,
      isError: true,
      error: new Error('boom'),
    });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.error')).toBeTruthy();
  });

  it('mostra lo stato prima sfida senza precedenti', () => {
    hookMock.mockReturnValue({
      model: modelWith(0),
      isLoading: false,
      isError: false,
      error: null,
    });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('screen.match.headtohead.firstMeeting')).toBeTruthy();
  });

  it('nello stato prima sfida dice cosa sono i numeri', () => {
    hookMock.mockReturnValue({
      model: modelWith(0),
      isLoading: false,
      isError: false,
      error: null,
    });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByText('gol fatti in media nelle ultime partite')).toBeTruthy();
  });

  it('mostra il contesto rivalita anche quando non esistono precedenti', () => {
    hookMock.mockReturnValue({
      model: modelWith(0),
      isLoading: false,
      isError: false,
      error: null,
      rivalry: { status: 'listed', lastUpdated: '2026-08-10T15:58:15Z' },
    });
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('headtohead.rivalry')).toBeTruthy();
  });

  it('sceglie la vista classica', () => {
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('headtohead.view.classic')).toBeTruthy();
  });

  it('sceglie la vista statistica', () => {
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="statistics" />);
    expect(screen.getByTestId('headtohead.view.statistics')).toBeTruthy();
  });

  it('ripiega su statistics quando la famiglia non e specificata', () => {
    render(<PreMatchHeadToHeadScreen {...props} />);
    expect(screen.getByTestId('headtohead.view.statistics')).toBeTruthy();
  });

  it('ripiega su statistics quando il flag dei mercati classici e spento', () => {
    classicFlagMock.mockReturnValue(false);
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('headtohead.view.statistics')).toBeTruthy();
    expect(screen.queryByTestId('headtohead.view.classic')).toBeNull();
  });

  it('sceglie la vista classica quando il flag dei mercati classici e acceso', () => {
    classicFlagMock.mockReturnValue(true);
    render(<PreMatchHeadToHeadScreen {...props} marketFamily="classic" />);
    expect(screen.getByTestId('headtohead.view.classic')).toBeTruthy();
  });
});
