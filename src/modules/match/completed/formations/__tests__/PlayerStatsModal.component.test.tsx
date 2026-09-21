import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { PlayerStatsModal } from '../components/PlayerStatsModal';

describe('PlayerStatsModal', () => {
  test('does not render when visible=false', () => {
    const { queryByText } = render(
      <PlayerStatsModal
        visible={false}
        onClose={jest.fn()}
        onOpenProfile={jest.fn()}
        playerName="Player"
        stats={{ minutes_played: 10 }}
      />,
    );

    expect(queryByText('Player')).toBeNull();
  });

  test('tap on backdrop closes; tap on card does not', () => {
    const onClose = jest.fn();

    const { getByTestId, getByText } = render(
      <PlayerStatsModal
        visible
        onClose={onClose}
        onOpenProfile={jest.fn()}
        playerName="Player"
        stats={{ minutes_played: 10 }}
      />,
    );

    // Tap sulla card: NON chiude
    fireEvent.press(getByText('Player'));
    expect(onClose).not.toHaveBeenCalled();

    // Tap sul backdrop: chiude
    fireEvent.press(getByTestId('player-stats-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('renders expanded stats grouped by sensible sections', () => {
    const { getByText } = render(
      <PlayerStatsModal
        visible
        onClose={jest.fn()}
        onOpenProfile={jest.fn()}
        playerName="Player"
        stats={{
          rating: 7.2,
          shots_off_target: 2,
          aerials_won: 4,
          fouls: 1,
          yellow_cards: 1,
          saves_inside_box: 3,
        }}
      />,
    );

    expect(getByText('Rendimento')).toBeTruthy();
    expect(getByText('Offensiva')).toBeTruthy();
    expect(getByText('Duelli')).toBeTruthy();
    expect(getByText('Disciplina')).toBeTruthy();
    expect(getByText('Portiere')).toBeTruthy();
    expect(getByText('Tiri fuori')).toBeTruthy();
    expect(getByText('Duelli aerei vinti')).toBeTruthy();
    expect(getByText('Cartellini gialli')).toBeTruthy();
    expect(getByText('Parate in area')).toBeTruthy();
  });

  test('hides expected metrics and metadata', () => {
    const { getByText, queryByText } = render(
      <PlayerStatsModal
        visible
        onClose={jest.fn()}
        onOpenProfile={jest.fn()}
        playerName="Player"
        stats={{
          rating: 7.2,
          fixture_id: 1,
          player_id: 9,
          expected_goals: 0.4,
          expected_assists: 0.2,
          extra_stats: 'hidden',
        }}
      />,
    );

    expect(getByText('Valutazione')).toBeTruthy();
    expect(queryByText(/expected/i)).toBeNull();
    expect(queryByText(/extra/i)).toBeNull();
    expect(queryByText('fixture_id')).toBeNull();
    expect(queryByText('player_id')).toBeNull();
  });

  test('formats event counters without decimals', () => {
    const { getByText, queryByText } = render(
      <PlayerStatsModal
        visible
        onClose={jest.fn()}
        onOpenProfile={jest.fn()}
        playerName="Player"
        stats={{
          captain: 1.4,
          substitutions: 1.5,
          injuries: 0.4,
          yellow_cards: 1.2,
          second_yellow_cards: 0,
          red_cards: 0.25,
        }}
      />,
    );

    expect(getByText('Capitano')).toBeTruthy();
    expect(getByText('Sostituzioni')).toBeTruthy();
    expect(getByText('Infortuni')).toBeTruthy();
    expect(getByText('Cartellini gialli')).toBeTruthy();
    expect(getByText('Secondi gialli')).toBeTruthy();
    expect(getByText('Cartellini rossi')).toBeTruthy();
    expect(queryByText(/1[.,]5/)).toBeNull();
    expect(queryByText(/1[.,]2/)).toBeNull();
    expect(queryByText(/0[.,]25/)).toBeNull();
  });
});
