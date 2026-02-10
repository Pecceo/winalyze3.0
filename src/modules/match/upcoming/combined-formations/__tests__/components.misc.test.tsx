// File: src/modules/match/upcoming/combined-formations/__tests__/components.misc.test.tsx
// Descrizione: Test smoke/interaction per componenti secondari del modulo.
// Responsabilita: Coprire LoadingState, PlayerBadge e PredictionsList.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { LoadingState } from '../../combined-formations/components/LoadingState';
import { PlayerBadge } from '../../combined-formations/components/PlayerBadge';
import { PredictionsList } from '../../combined-formations/components/PredictionsList';

describe('combined-formations misc components', () => {
  test('LoadingState renders default and custom message', () => {
    const { getByLabelText, getByText, rerender } = render(<LoadingState />);
    expect(getByLabelText('Caricamento formazioni…')).toBeTruthy();
    expect(getByText('Caricamento formazioni…')).toBeTruthy();

    rerender(<LoadingState message="Sto caricando" />);
    expect(getByLabelText('Sto caricando')).toBeTruthy();
    expect(getByText('Sto caricando')).toBeTruthy();
  });

  test('PlayerBadge shows selected text and emits press callback', () => {
    const onPress = jest.fn();
    const player = { id: 10, name: 'Mario Rossi', number: 7, row: 2, col: 1, team_id: 'H' };

    const { getByText } = render(<PlayerBadge player={player} selected onPress={onPress} />);

    expect(getByText('#7 Mario Rossi (selezionato)')).toBeTruthy();
    fireEvent.press(getByText('#7 Mario Rossi (selezionato)'));
    expect(onPress).toHaveBeenCalledWith(player);
  });

  test('PredictionsList renders rows and returns null for empty list', () => {
    const { queryByTestId, rerender, getByTestId, getByText } = render(
      <PredictionsList predictions={[]} />,
    );

    expect(queryByTestId('combined-predictions-list')).toBeNull();

    rerender(<PredictionsList predictions={['Primo testo', 'Secondo testo']} />);
    expect(getByTestId('combined-predictions-list')).toBeTruthy();
    expect(getByText('Previsioni')).toBeTruthy();
    expect(getByText('Primo testo')).toBeTruthy();
    expect(getByText('Secondo testo')).toBeTruthy();
  });
});
