import { render } from '@testing-library/react-native';
import React from 'react';

import { PlayerFormTabScreen } from '@/modules/player/form/screens/PlayerFormTabScreen';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({ isPlayerFormEnabled: () => false }));

// Mock dell'hook per evitare chiamate reali
jest.mock('@/modules/player/form/hooks/usePlayerForm', () => ({
  usePlayerForm: () => ({ data: [], isLoading: false, isError: false }),
}));

jest.mock('@/modules/player/form/hooks/usePlayerMatchStats', () => ({
  usePlayerMatchStats: () => ({ data: null, isLoading: false, isError: false, error: null }),
}));

describe('PlayerFormTabScreen feature flag', () => {
  it('shows disabled message and suggestion when feature is off', () => {
    const { getByText } = render(<PlayerFormTabScreen playerId="1" />);
    expect(getByText('Funzione non disponibile al momento')).toBeTruthy();
    expect(
      getByText('Stiamo lavorando per abilitarla presto. Consulta le FAQ o riprova più tardi.'),
    ).toBeTruthy();
  });
});
