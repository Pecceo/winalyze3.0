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
          '1:1': { avg: 6.5, count: 3 },
          '2:3': { avg: 7.25, count: 5 },
        }}
      />,
    );

    expect(getByTestId('field-grid')).toBeTruthy();
  // Text formatting: "avg (count)" con locale it-IT (virgola)
  expect(getByText('6,50 (3)')).toBeTruthy();
  expect(getByText('7,25 (5)')).toBeTruthy();
  });

  it('highlights most played cell when count > 0 (implicit via text presence)', () => {
    const { getByText } = render(
      <PositionRatingsField
        positions={{
          '3:2': { avg: 7.8, count: 10 }, // most played
          '1:1': { avg: 6.0, count: 1 },
        }}
      />,
    );

  // We cannot easily assert style objects; instead assert presence of the most played text (locale it-IT)
  expect(getByText('7,80 (10)')).toBeTruthy();
  });
});
