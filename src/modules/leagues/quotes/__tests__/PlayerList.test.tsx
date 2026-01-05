// File: src/modules/leagues/quotes/__tests__/PlayerList.test.tsx
// Descrizione: Test del componente PlayerList (selezione giocatore).
// Note: Verifica emissione onSelect.
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { PlayerList } from '../components/PlayerList';
import type { Player } from '../services/schemas';

describe('PlayerList', () => {
  it('emits onSelect when a player is pressed', () => {
    const players: Array<Pick<Player, 'id' | 'display_name'>> = [
      { id: 'p1', display_name: 'Leao' },
      { id: 'p2', display_name: 'Lautaro' },
    ];
    const onSelect = jest.fn();

    const { getByText } = render(<PlayerList players={players} onSelect={onSelect} />);

    fireEvent.press(getByText('Leao'));
    expect(onSelect).toHaveBeenCalledWith(players[0]);
  });
});
