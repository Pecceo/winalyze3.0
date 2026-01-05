// File: src/modules/homepage/price/__tests__/unit/usePlans.spec.tsx
// Descrizione: Test dell'hook usePlans per flusso enabled/disabled e dati.

/* eslint-disable @typescript-eslint/no-explicit-any */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { usePlans } from '../../hooks/usePlans';

jest.mock('../../services/queries', () => ({
  fetchPlans: jest.fn(async () => [
    {
      id: 'bronze',
      name: 'Bronze',
      price: '€4,99',
      period: '/mese',
      description: 'x',
      features: [],
      buttonText: 'Abbonati',
      color: '#C58A45',
    },
  ]),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient();
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe('usePlans', () => {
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
  });
});
