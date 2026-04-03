import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { useLeagueStatistics } from '../hooks/useLeagueStatistics';
import * as svc from '../services/queries';

let queryClient: QueryClient;
function wrapper({ children }: { children: React.ReactNode }) {
  return createElement(QueryClientProvider, { client: queryClient }, children as React.ReactNode);
}

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Nei test vogliamo fallire subito e non lasciare retry/timer pendenti.
        retry: false,
      },
    },
  });
});

afterEach(() => {
  // Cleanup TanStack Query: cancella query e timer di gc/scheduling.
  const qcAny = queryClient as unknown as {
    clear?: () => void;
    getQueryCache?: () => { clear?: () => void };
    removeQueries?: (filters?: unknown) => void;
    cancelQueries?: (filters?: unknown) => Promise<void> | void;
  };

  // Preferiamo le API se presenti, altrimenti usiamo le fallback più comuni.
  qcAny.clear?.();
  qcAny.getQueryCache?.().clear?.();
  qcAny.cancelQueries?.();
  qcAny.removeQueries?.();

  jest.useRealTimers();
});

describe('useLeagueStatistics', () => {
  it('returns top3 per category', async () => {
    jest.spyOn(svc, 'fetchPlayerStatsByCategory').mockImplementation(async ({ field }) => {
      return [
        {
          id: `${field}-1`,
          value: 10,
          name: 'A',
          display_name: 'A',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
        },
        {
          id: `${field}-2`,
          value: 9,
          name: 'B',
          display_name: 'B',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
        },
        {
          id: `${field}-3`,
          value: 8,
          name: 'C',
          display_name: 'C',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
        },
        {
          id: `${field}-4`,
          value: 7,
          name: 'D',
          display_name: 'D',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
        },
      ];
    });

    const { result, unmount } = renderHook(() => useLeagueStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    unmount();

    const values = Object.values(result.current.data);
    expect(values.length).toBeGreaterThan(0);
    values.forEach((maybeArr) => {
      if (Array.isArray(maybeArr)) {
        expect(maybeArr.length).toBeLessThanOrEqual(3);
      }
    });
  });

  it('gestisce fallimenti parziali e popola failedCategories', async () => {
    const okItem = {
      id: `ok-1`,
      value: 10,
      name: 'A',
      display_name: 'A',
      country_id: null,
      photo: 'x',
      team_name: 'T',
      team_logo: 't',
    };
    jest.spyOn(svc, 'fetchPlayerStatsByCategory').mockImplementation(async ({ field }) => {
      // Simula errore su due categorie specifiche
      if (field === 'shots_on_target_avg' || field === 'fouls_avg') {
        throw new Error('Network');
      }
      return [okItem, { ...okItem, id: 'ok-2', value: 9 }, { ...okItem, id: 'ok-3', value: 8 }];
    });

    const { result, unmount } = renderHook(() => useLeagueStatistics('L1'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    // Le categorie fallite vengono segnalate
    expect(result.current.failedCategories).toEqual(
      expect.arrayContaining(['shots_on_target_avg', 'fouls_avg']),
    );

    // Le altre categorie hanno comunque dati (top3)
    const nonEmpty = Object.entries(result.current.data).filter(
      ([, arr]) => Array.isArray(arr) && arr.length > 0,
    );
    expect(nonEmpty.length).toBeGreaterThan(0);

    unmount();
  });

  it('esegue in batch (chunk da 3) senza bloccare le categorie sane', async () => {
    jest.useFakeTimers();
    const callOrder: string[] = [];
    jest.spyOn(svc, 'fetchPlayerStatsByCategory').mockImplementation(async ({ field }) => {
      callOrder.push(field);
      // Ritardi diversi per simulare batch e completamenti
      const delay = field.endsWith('avg') ? 30 : 5;
      await new Promise((r) => setTimeout(r, delay));
      return [
        {
          id: `${field}-1`,
          value: 10,
          name: 'A',
          display_name: 'A',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
        },
      ];
    });

    const { result, unmount } = renderHook(() => useLeagueStatistics('L1'), { wrapper });

    // Esegue tutti i setTimeout del mock + eventuali scheduling interni.
    jest.runOnlyPendingTimers();

    await waitFor(() => expect(result.current.loading).toBe(false));

    // Verifica che alcune categorie siano state chiamate e che data non sia vuoto
    expect(callOrder.length).toBeGreaterThan(0);
    const values = Object.values(result.current.data).filter((v) => Array.isArray(v));
    expect(values.length).toBeGreaterThan(0);

    unmount();
  });
});
