// File: src/modules/match/completed/statistics/__tests__/StatsRow.test.tsx
// Descrizione: Test UI per StatsRow (label, valori e formattazione percentuale).
// Responsabilità: Assicurare rendering corretto dei valori home/away e dell'accessibilityLabel.
// Utilizzo: Eseguito in CI/local per validare il componente presentazionale.

// Import librerie di base per i test
import { render } from '@testing-library/react-native';
import React from 'react';

// Import componenti da testare
import { StatsRow } from '../components/StatsRow';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

describe('StatsRow', () => {
  it('renders count values and label', () => {
    const { getByText, getByTestId } = render(
      <StatsRow
        item={{ key: 'shots', i18nKey: 'fields.shots', home: 10, away: 8 }}
      />,
    );

    expect(getByText('10')).toBeTruthy();
    expect(getByText('Tiri')).toBeTruthy();
    expect(getByText('8')).toBeTruthy();
    expect(getByTestId('match-statistics-row-shots')).toBeTruthy();
  });

  it('formats percent values with %', () => {
    const { getByText, getByLabelText } = render(
      <StatsRow
        item={{
          key: 'possession',
          i18nKey: 'fields.possession',
          home: 55,
          away: 45,
          kind: 'percent',
        }}
      />,
    );

    expect(getByText('55%')).toBeTruthy();
    expect(getByText('45%')).toBeTruthy();
    expect(getByLabelText('Possesso: 55% - 45%')).toBeTruthy();
  });
});
