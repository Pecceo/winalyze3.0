import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { PlayerFormTabScreen } from '@/modules/player/form/screens/PlayerFormTabScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({ isPlayerFormEnabled: () => true }));

const mockUsePlayerForm = jest.fn();
const mockUsePlayerMatchStats = jest.fn();

jest.mock('@/modules/player/form/hooks/usePlayerForm', () => ({
  usePlayerForm: (...args: unknown[]) => mockUsePlayerForm(...args),
}));

jest.mock('@/modules/player/form/hooks/usePlayerMatchStats', () => ({
  usePlayerMatchStats: (...args: unknown[]) => mockUsePlayerMatchStats(...args),
}));

describe('PlayerFormTabScreen', () => {
  beforeEach(() => {
    mockUsePlayerForm.mockReturnValue({ data: [], isLoading: false, isError: false });
    mockUsePlayerMatchStats.mockReturnValue({ data: null, isLoading: false, isError: false });
  });

  it('keeps form enabled when teamId is absent', () => {
    const { getByTestId } = render(<PlayerFormTabScreen playerId="1" />);
    expect(getByTestId('screen.player.form.empty')).toBeTruthy();
    expect(mockUsePlayerForm).toHaveBeenCalledWith(
      expect.objectContaining({ playerId: '1', teamId: undefined, enabled: true }),
    );
  });

  it('renders matches list without header title when data is available', () => {
    mockUsePlayerForm.mockReturnValueOnce({
      data: [
        {
          id: 1,
          date: '2025-01-01T12:00:00.000Z',
          status: 'FT',
          round: '1',
          league_id: 1,
          season_id: 2025,
          home_team_id: 10,
          away_team_id: 20,
          score_home: 2,
          score_away: 1,
          home_team: { id: 10, name: 'Home', logo: null },
          away_team: { id: 20, name: 'Away', logo: null },
          rating: 7.0,
          minutes_played: 90,
          appearance: { status: 'starter' },
        },
      ],
      isLoading: false,
      isError: false,
    });
    const { queryByTestId, queryByText, getByTestId, getByText } = render(
      <PlayerFormTabScreen playerId="1" teamId="10" />,
    );
    expect(queryByText('Tutte le Partite (1)')).toBeNull();
    expect(getByTestId('player.form.limit.all')).toBeTruthy();
    expect(getByTestId('player.form.filter.all')).toBeTruthy();
    expect(queryByTestId('player.form.filter.absent')).toBeNull();
    expect(getByText('Away')).toBeTruthy();
  });

  it('supports all matches limit without showing the manual refresh button', () => {
    mockUsePlayerForm.mockReturnValue({
      data: [
        {
          id: 1,
          date: '2025-01-01T12:00:00.000Z',
          status: 'FT',
          round: '1',
          league_id: 1,
          season_id: 2025,
          home_team_id: 10,
          away_team_id: 20,
          score_home: 2,
          score_away: 1,
          home_team: { id: 10, name: 'Home', logo: null },
          away_team: { id: 20, name: 'Away', logo: null },
          rating: 7.0,
          minutes_played: 90,
          appearance: { status: 'starter' },
        },
      ],
      isLoading: false,
      isError: false,
      isFetching: false,
    });

    const { getByTestId, getByText, queryByTestId } = render(
      <PlayerFormTabScreen playerId="1" teamId="10" />,
    );

    expect(queryByTestId('player.form.refresh')).toBeNull();
    fireEvent.press(getByTestId('player.form.limit.all'));
    expect(getByText('Forma · tutte')).toBeTruthy();
    expect(mockUsePlayerForm).toHaveBeenLastCalledWith(
      expect.objectContaining({ limitCount: null }),
    );
  });
});
