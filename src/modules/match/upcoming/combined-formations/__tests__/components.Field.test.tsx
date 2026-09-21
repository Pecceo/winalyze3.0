// File: src/modules/match/upcoming/combined-formations/__tests__/components.Field.test.tsx
// Descrizione: Test del campo duelli (dot, selezione, linee di duello).
// Responsabilità: Render dopo layout, press, evidenziazione selezione/vicini.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { Field } from '../components/Field';
import type { PlayerView } from '../types';

const player = (id: number, teamId: string, row: number, col = 1): PlayerView => ({
  id,
  name: `Player ${id}`,
  number: String(id),
  photo: null,
  row,
  col,
  team_id: teamId,
});

const homePlayers = [player(1, 'H', 1), player(2, 'H', 2), player(3, 'H', 3)];
const awayPlayers = [player(11, 'A', 1), player(12, 'A', 2), player(13, 'A', 3)];

const positions: Record<string, { x: number; y: number }> = {
  '1': { x: 0.5, y: 0.05 },
  '2': { x: 0.5, y: 0.2 },
  '3': { x: 0.5, y: 0.4 },
  '13': { x: 0.5, y: 0.6 },
  '12': { x: 0.5, y: 0.8 },
  '11': { x: 0.5, y: 0.95 },
};
const getPlayerPosition = (p: PlayerView) => positions[String(p.id)] ?? { x: 0.5, y: 0.5 };

function layoutField(getByTestId: (id: string) => unknown) {
  fireEvent(getByTestId('combined-field') as never, 'layout', {
    nativeEvent: { layout: { width: 360, height: 864 } },
  });
}

describe('Field (Duelli)', () => {
  it('renders every player (GK inclusi) after layout with formations', () => {
    const { getByTestId, getByText } = render(
      <Field
        homeFormation="4-3-3"
        awayFormation="3-5-2"
        homePlayers={homePlayers}
        awayPlayers={awayPlayers}
        getPlayerPosition={getPlayerPosition}
      />,
    );
    layoutField(getByTestId);

    for (const p of [...homePlayers, ...awayPlayers]) {
      expect(getByTestId(`combined-player-${p.id}`)).toBeTruthy();
    }
    expect(getByText('(4-3-3)')).toBeTruthy();
    expect(getByText('(3-5-2)')).toBeTruthy();
  });

  it('emits onPlayerPress and shows duel lines for selection with nearby', () => {
    const onPlayerPress = jest.fn();
    const selected = homePlayers[2];
    const { getByTestId, queryByTestId, rerender } = render(
      <Field
        homeFormation=""
        awayFormation=""
        homePlayers={homePlayers}
        awayPlayers={awayPlayers}
        getPlayerPosition={getPlayerPosition}
        onPlayerPress={onPlayerPress}
      />,
    );
    layoutField(getByTestId);

    expect(queryByTestId('combined-duel-lines')).toBeNull();

    fireEvent.press(getByTestId('combined-player-3'));
    expect(onPlayerPress).toHaveBeenCalledWith(expect.objectContaining({ id: 3 }));

    rerender(
      <Field
        homeFormation=""
        awayFormation=""
        homePlayers={homePlayers}
        awayPlayers={awayPlayers}
        selectedPlayer={selected}
        nearbyPlayers={[awayPlayers[2]]}
        getPlayerPosition={getPlayerPosition}
        onPlayerPress={onPlayerPress}
      />,
    );
    expect(getByTestId('combined-duel-lines')).toBeTruthy();
  });
});
