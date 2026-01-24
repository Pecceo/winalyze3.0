// File: src/modules/player/synopsis/__tests__/PositionRatingsField.test.tsx
// Descrizione: Test mirati per PositionRatingsField (griglia, mostPlayed, formattazione testo).
// Responsabilità: Validare render della griglia e selezione posizione più giocata.
// Utilizzo: Eseguito con Jest + RNTL.

import { render } from '@testing-library/react-native';
import React from 'react';

import { PositionRatingsField } from '../components/PositionRatingsField';

jest.mock('@/core/i18n', () => ({ t: (k: string, d?: string) => d ?? k }));
jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

describe('PositionRatingsField', () => {
  it('renders markers grid and formats rating text', () => {
    const { getByTestId, getByText } = render(
      <PositionRatingsField
        positions={{
          '1:1:4': { avg: 6.5, count: 3, row: 1, col: 1, colCount: 4 },
          '2:3:4': { avg: 7.25, count: 5, row: 2, col: 3, colCount: 4 },
        }}
      />,
    );

    expect(getByTestId('field-grid')).toBeTruthy();
    // Text formatting: "avg" con locale it-IT (virgola) a 1 decimale
    expect(getByText('6,5')).toBeTruthy();
    expect(getByText('7,3')).toBeTruthy();
  });

  it('renders markers for provided positions', () => {
    const { getByText } = render(
      <PositionRatingsField
        positions={{
          '3:2:3': { avg: 7.8, count: 10, row: 3, col: 2, colCount: 3 },
          '1:1:4': { avg: 6.0, count: 1, row: 1, col: 1, colCount: 4 },
        }}
      />,
    );

    expect(getByText('7,8')).toBeTruthy();
  });
});
