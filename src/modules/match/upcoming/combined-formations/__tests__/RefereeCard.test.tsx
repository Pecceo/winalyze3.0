import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { RefereeCard } from '../components/RefereeCard';

const referee = {
  name: 'Marco Guida',
  imagePath: null,
  matchesCount: 12,
  yellowsPerMatch: 1.0,
  foulsPerMatch: 19.0,
  severity: 'balanced' as const,
  foulsMultiplier: 1,
  cardsMultiplier: 1,
};

describe('RefereeCard', () => {
  test('sfondo trasparente e mostra entrambe le medie per intero', () => {
    const { getByTestId, getByText } = render(<RefereeCard referee={referee} />);

    const card = getByTestId('combined-referee-card');
    const flat = StyleSheet.flatten(card.props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');

    // Entrambi i valori visibili (nessun troncamento su una sola riga)
    expect(getByText('1.0')).toBeTruthy();
    expect(getByText('19.0')).toBeTruthy();
    expect(getByText('gialli/partita')).toBeTruthy();
    expect(getByText('falli/partita')).toBeTruthy();
  });
});
