// File: src/modules/match/upcoming/combined-formations/__tests__/components.Field.test.tsx
// Descrizione: Test di smoke per il componente Field.
// Responsabilità: Verificare che le formazioni e i giocatori vengano renderizzati.
// Utilizzo: Suite Jest del modulo combined-formations.

import { render } from '@testing-library/react-native';
import React from 'react';

import { Field } from '@/modules/match/upcoming/combined-formations/components/Field';

describe('Field component', () => {
  test('renders players', () => {
    const { getAllByText } = render(
      <Field
        homeFormation="4-3-3"
        awayFormation="3-5-2"
        homePlayers={[
          { id: 1, name: 'H1', number: 1, photo: null, row: 1, col: 1, team_id: 'H' },
          { id: 2, name: 'H2', number: 2, photo: null, row: 2, col: 1, team_id: 'H' },
        ]}
        awayPlayers={[
          { id: 3, name: 'A1', number: 3, photo: null, row: 1, col: 1, team_id: 'A' },
          { id: 4, name: 'A2', number: 2, photo: null, row: 2, col: 1, team_id: 'A' },
        ]}
      />,
    );
    // Verifica presenza di alcune maglie/etichette numeriche sul campo
    expect(getAllByText('2').length).toBeGreaterThan(0);
  });

  test('renders every player in a five-player row', () => {
    const midfielders = Array.from({ length: 5 }, (_, index) => ({
      id: index + 10,
      name: `Midfielder ${index + 1}`,
      number: index + 2,
      photo: null,
      row: 3,
      col: index + 1,
      team_id: 'H',
    }));

    const { getByTestId } = render(
      <Field
        homeFormation="3-5-2"
        awayFormation=""
        homePlayers={[
          { id: 1, name: 'Goalkeeper', number: 1, photo: null, row: 1, col: 1, team_id: 'H' },
          ...midfielders,
        ]}
        awayPlayers={[]}
      />,
    );

    for (const player of midfielders) {
      expect(getByTestId(`combined-player-${player.id}`)).toBeTruthy();
    }
  });
});
