// File: src/modules/match/completed/statistics/__tests__/useMatchStatistics.hook.test.ts
// Descrizione: Test del hook useMatchStatistics (fetch + cache TanStack Query).
// Responsabilità: Verificare chiamata al service e data normalizzata in array.
// Utilizzo: Garantisce copertura minima sui path dei dati nello screen.

// Import librerie di base per i test
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

// Import moduli da testare
import { useMatchStatistics } from '../hooks/useMatchStatistics';
import { getMatchStatistics } from '../services/getMatchStatistics';

jest.mock('../services/getMatchStatistics');

const createWrapper = () => {
  const queryClient = new QueryClient();
  // In questo repo Jest/Babel a volte fatica a parsare JSX in file .ts.
  // Usiamo React.createElement per evitare errori di parsing.
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  return { Wrapper, queryClient };
};

describe('useMatchStatistics', () => {
  it('returns data from getMatchStatistics service', async () => {
    (getMatchStatistics as jest.Mock).mockResolvedValue({
      status: 'success',
      data: [{ key: 'shots', i18nKey: 'fields.shots', home: 5, away: 3 }],
    });
    const { Wrapper } = createWrapper();

    const { result } = renderHook(() => useMatchStatistics('fx1'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.status).toBe('success');
    expect(result.current.data).toHaveLength(1);
    expect(result.current.data?.[0]?.key).toBe('shots');
    expect(result.current.stats).toHaveLength(1);
    expect(getMatchStatistics).toHaveBeenCalledWith('fx1', expect.any(Object));

    // Nessun cleanup esplicito: QueryClient è locale al singolo test.
  });

  it('exposes error contract state from the service result', async () => {
    (getMatchStatistics as jest.Mock).mockResolvedValue({
      status: 'error',
      error: new Error('boom'),
      errorCode: 'fetch',
    });
    const { Wrapper } = createWrapper();

    const { result } = renderHook(() => useMatchStatistics('fx-error'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.status).toBe('error');
    expect(result.current.errorCode).toBe('fetch');
    expect(result.current.error?.message).toBe('boom');
    expect(result.current.stats).toEqual([]);
  });
});
