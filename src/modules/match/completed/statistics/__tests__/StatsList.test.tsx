// File: src/modules/match/completed/statistics/__tests__/StatsList.test.tsx
// Descrizione: Test UI base per StatsList (render item e fallback VirtualList/FlatList).
// Responsabilità: Verificare label i18n, testID e valori renderizzati.
// Utilizzo: Eseguito in CI per garantire output consistente del componente.

// Import librerie di base per i test
import { render } from '@testing-library/react-native';
import React from 'react';

// Import componenti da testare
import { StatsList } from '../components/StatsList';
import { MATCH_STATISTICS_LIST_TEST_ID } from '../constants/statDefinitions';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

// Forza l'assenza di FlashList in ambiente test
jest.mock('@shopify/flash-list', () => ({ FlashList: undefined }), { virtual: true });

describe('StatsList', () => {
  it('renders items via FlatList fallback when FlashList is unavailable', () => {
    const data = [
      { key: 'shots' as const, i18nKey: 'fields.shots', home: 7, away: 9 },
      {
        key: 'possession' as const,
        i18nKey: 'fields.possession',
        home: 60,
        away: 40,
        kind: 'percent' as const,
      },
    ];

    const { getByText, getByTestId, getByRole, getByLabelText } = render(<StatsList data={data} />);

    expect(getByText('Tiri Totali')).toBeTruthy();
    expect(getByText('7')).toBeTruthy();
    expect(getByText('9')).toBeTruthy();
    expect(getByText('60%')).toBeTruthy();
    expect(getByText('40%')).toBeTruthy();
    expect(getByTestId(MATCH_STATISTICS_LIST_TEST_ID)).toBeTruthy();
    expect(getByRole('list')).toBeTruthy();
    expect(getByLabelText('Statistiche')).toBeTruthy();
  });
});
