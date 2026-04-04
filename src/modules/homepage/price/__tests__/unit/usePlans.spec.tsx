// File: src/modules/homepage/price/__tests__/unit/usePlans.spec.tsx
// Descrizione: Test dell'hook usePlans per flusso enabled/disabled e dati.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { usePlans } from '../../hooks/usePlans';
import { fetchPlans } from '../../services/queries';

jest.mock('../../services/queries', () => ({
  fetchPlans: jest.fn(),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('usePlans', () => {
  const fetchPlansMock = fetchPlans as jest.MockedFunction<typeof fetchPlans>;

  beforeEach(() => {
    fetchPlansMock.mockResolvedValue([
      {
        id: 'bronze',
        name: 'Bronze',
        price: '€4,99',
        period: '/mese',
        description: 'x',
        features: [],
        buttonText: 'Abbonati',
        color: '#C58A45',
        popular: false,
        checkoutEnabled: false,
      },
    ]);
  });

  test('ritorna i piani', async () => {
    const { result } = renderHook(() => usePlans(true), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.length).toBe(1);
    expect(result.current.error).toBeNull();
  });

  test('disabled non esegue query', () => {
    const { result } = renderHook(() => usePlans(false), { wrapper });
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual([]);
    expect(fetchPlansMock).not.toHaveBeenCalled();
  });

  test('ordina i piani per prezzo numerico', async () => {
    fetchPlansMock.mockResolvedValueOnce([
      {
        id: 'expensive',
        name: 'Expensive',
        price: '€12,00',
        period: '/mese',
        description: 'x',
        features: [],
        buttonText: 'Buy',
        color: '#000',
        popular: false,
        checkoutEnabled: true,
      },
      {
        id: 'cheap',
        name: 'Cheap',
        price: '€4,00',
        period: '/mese',
        description: 'x',
        features: [],
        buttonText: 'Buy',
        color: '#000',
        popular: false,
        checkoutEnabled: true,
      },
      {
        id: 'unknown',
        name: 'Unknown',
        price: 'n/a',
        period: '/mese',
        description: 'x',
        features: [],
        buttonText: 'Buy',
        color: '#000',
        popular: false,
        checkoutEnabled: true,
      },
    ]);

    const { result } = renderHook(() => usePlans(true), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data.map((p) => p.id)).toEqual(['cheap', 'expensive', 'unknown']);
  });
});
