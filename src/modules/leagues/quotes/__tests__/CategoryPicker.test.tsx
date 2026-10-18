// File: src/modules/leagues/quotes/__tests__/CategoryPicker.test.tsx
// Descrizione: Test del componente CategoryPicker (selezione categorie i18n Partita/Squadra/Giocatore).
// Note: Usa labels tradotte, verifica chiamate onPick.
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { CategoryPicker } from '../components/CategoryPicker';

describe('CategoryPicker', () => {
  it('calls onPick with selected category', () => {
    const onPick = jest.fn();
    const { getByTestId, getByText } = render(<CategoryPicker onPick={onPick} />);

    fireEvent.press(getByText('Partita'));
    expect(onPick).toHaveBeenCalledWith('Partita');

    fireEvent.press(getByText('Squadra'));
    expect(onPick).toHaveBeenCalledWith('Squadra');

    fireEvent.press(getByText('Giocatore'));
    expect(onPick).toHaveBeenCalledWith('Giocatore');

    for (const category of ['Partita', 'Squadra', 'Giocatore']) {
      const style = StyleSheet.flatten(getByTestId(`category-${category}`).props.style);
      expect(style.backgroundColor).toBe('transparent');
      expect(style.borderWidth).toBe(0);
    }
  });
});
