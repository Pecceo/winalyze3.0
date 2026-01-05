// File: src/modules/leagues/quotes/__tests__/BookmakersList.test.tsx
// Descrizione: Test del componente BookmakersList (rendering linee e quote correnti).
// Note: Verifica visualizzazione linea/odd.
import { render } from '@testing-library/react-native';
import React from 'react';

import { BookmakersList } from '../components/BookmakersList';

describe('BookmakersList', () => {
  it('renders bookmakers with line and odd when provided', () => {
    const items = [
      { id: 'b1', name: 'BK1', currentLine: 2.5, currentOdd: 1.85 },
      { id: 'b2', name: 'BK2', currentOdd: 1.9 },
    ];

    const { getByText } = render(<BookmakersList items={items} />);

    expect(getByText(/BK1/)).toBeTruthy();
    expect(getByText(/Linea 2\.5/)).toBeTruthy();
    expect(getByText(/1.85/)).toBeTruthy();
    expect(getByText(/BK2/)).toBeTruthy();
    expect(getByText(/1.9/)).toBeTruthy();
  });
});
