import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchFormationsTabScreen } from '../screens/MatchFormationsTabScreen';

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

const mockIsEnabled = jest.fn(() => true);
jest.mock('@/core/flags', () => ({
  isMatchCompletedFormationsEnabled: () => mockIsEnabled(),
}));

jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
}));

const mockUseMatchFormations = jest.fn();
jest.mock('../hooks/useMatchFormations', () => ({
  useMatchFormations: (...args: unknown[]) => mockUseMatchFormations(...args),
}));

const mockUseMatchSubstitutions = jest.fn();
jest.mock('../hooks/useMatchSubstitutions', () => ({
  useMatchSubstitutions: (...args: unknown[]) => mockUseMatchSubstitutions(...args),
}));

jest.mock('../hooks/usePlayerMatchStats', () => ({
  usePlayerMatchStats: () => ({ data: [] }),
}));

describe('MatchFormationsTabScreen substitutions', () => {
  beforeEach(() => {
    mockIsEnabled.mockReturnValue(true);
    mockUseMatchFormations.mockReturnValue({
      isLoading: false,
      isError: false,
      playersHome: [],
      playersAway: [],
      formationHome: null,
      formationAway: null,
      mvpPlayerId: null,
      stats: [{ fixture_id: 'f', player_id: 10, rating: 7.2 }],
    });
  });

  test('renders substitutions filter, coach row and list for selected team', () => {
    mockUseMatchSubstitutions.mockReturnValue({
      filter: 'home',
      setFilter: jest.fn(),
      isLoading: false,
      isError: false,
      isEmpty: false,
      all: [],
      coachHome: 'Mister Rossi',
      coachAway: 'Mister Bianchi',
      filtered: [
        {
          id: 1,
          minute: 60,
          player: { id: 10, display_name: 'In' },
          related_player: { id: 20, display_name: 'Out', team_id: 1 },
        },
      ],
      grouped: {
        home: [],
        away: [],
      },
    });

    const { getByLabelText, getByText } = render(
      <MatchFormationsTabScreen
        fixtureId="f"
        home={{ id: 1, name: 'Home' }}
        away={{ id: 2, name: 'Away' }}
      />,
    );

    // Filtro (solo loghi ma con a11y label)
    expect(getByLabelText('Casa')).toBeTruthy();
    expect(getByLabelText('Trasferta')).toBeTruthy();

    // Coach row
    expect(getByText('Allenatore')).toBeTruthy();
    expect(getByText('Mister Rossi')).toBeTruthy();

    // Contenuti lista
    expect(getByText('In')).toBeTruthy();
    expect(getByText('Out')).toBeTruthy();
    expect(mockUseMatchSubstitutions).toHaveBeenCalledWith(
      expect.objectContaining({ playerStats: [{ fixture_id: 'f', player_id: 10, rating: 7.2 }] }),
    );
  });

  test('renders empty state when substitutions are empty', () => {
    mockUseMatchSubstitutions.mockReturnValue({
      filter: 'home',
      setFilter: jest.fn(),
      isLoading: false,
      isError: false,
      isEmpty: true,
      all: [],
      coachHome: null,
      coachAway: null,
      filtered: [],
      grouped: { home: [], away: [] },
    });

    const { getByText } = render(
      <MatchFormationsTabScreen
        fixtureId="f"
        home={{ id: 1, name: 'Home' }}
        away={{ id: 2, name: 'Away' }}
      />,
    );

    expect(getByText('Nessuna sostituzione disponibile')).toBeTruthy();
  });

  test('renders error when feature flag is disabled', () => {
    mockIsEnabled.mockReturnValue(false);

    const { getByText } = render(
      <MatchFormationsTabScreen
        fixtureId="f"
        home={{ id: 1, name: 'Home' }}
        away={{ id: 2, name: 'Away' }}
      />,
    );

    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
  });
});
