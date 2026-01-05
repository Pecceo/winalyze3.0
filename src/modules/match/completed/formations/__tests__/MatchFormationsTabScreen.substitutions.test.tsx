import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchFormationsTabScreen } from '../screens/MatchFormationsTabScreen';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/flags', () => ({
  isMatchCompletedFormationsEnabled: () => true,
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

jest.mock('../hooks/useMatchFormations', () => ({
  useMatchFormations: () => ({
    isLoading: false,
    isError: false,
    playersHome: [],
    playersAway: [],
    formationHome: null,
    formationAway: null,
    mvpPlayerId: null,
  }),
}));

const mockUseMatchSubstitutions = jest.fn();
jest.mock('../hooks/useMatchSubstitutions', () => ({
  useMatchSubstitutions: (...args: unknown[]) => mockUseMatchSubstitutions(...args),
}));

jest.mock('../hooks/usePlayerMatchStats', () => ({
  usePlayerMatchStats: () => ({ data: [] }),
}));

describe('MatchFormationsTabScreen substitutions', () => {
  test('when filter=all renders home + away sections', () => {
    mockUseMatchSubstitutions.mockReturnValue({
      filter: 'all',
      setFilter: jest.fn(),
      isLoading: false,
      isError: false,
      isEmpty: false,
      all: [],
      filtered: [],
      grouped: {
        home: [
          {
            id: 1,
            minute: 60,
            player: { id: 10, display_name: 'In' },
            related_player: { id: 20, display_name: 'Out', team_id: 1 },
          },
        ],
        away: [
          {
            id: 2,
            minute: 70,
            player: { id: 11, display_name: 'In2' },
            related_player: { id: 21, display_name: 'Out2', team_id: 2 },
          },
        ],
      },
    });

    const { getByText } = render(
      <MatchFormationsTabScreen
        fixtureId="f"
        home={{ id: 1, name: 'Home', logo: 'home.png' }}
        away={{ id: 2, name: 'Away', logo: 'away.png' }}
      />,
    );

    // Titoli sezione
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();

    // Contenuti liste (righe substitutions)
    expect(getByText('In')).toBeTruthy();
    expect(getByText('Out')).toBeTruthy();
    expect(getByText('In2')).toBeTruthy();
    expect(getByText('Out2')).toBeTruthy();
  });
});
