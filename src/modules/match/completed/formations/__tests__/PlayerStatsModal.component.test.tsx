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
});
