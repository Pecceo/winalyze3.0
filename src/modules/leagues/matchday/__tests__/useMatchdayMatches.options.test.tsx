// File: src/modules/leagues/matchday/__tests__/useMatchdayMatches.options.test.tsx
// Obiettivo: coprire i percorsi di configurazione dei hook per refetchInterval e opzioni di query.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useDefaultRound, useFixtures } from '../hooks/useMatchdayMatches';
import * as queries from '../services/queries';
import { matchdayQueryKeys as QK } from '../services/queryKeys';

jest.mock('../services/queries');
jest.mock('@/src/core/supabase', () => ({
  getSupabaseClient: jest.fn(() => undefined),
}));

describe('useMatchdayMatches options', () => {
  it('query keys separate the same round label across canonical stages', () => {
    expect(QK.readModel('636', '26808:700:13', 'classic', 26808)).not.toEqual(
      QK.readModel('636', '26808:701:13', 'classic', 26808),
    );
    expect(QK.scheduleIndex('636', 26808)).toEqual(QK.scheduleIndex('636', '26808'));
  });

  type QueryWithOptions = { options?: { refetchInterval?: unknown; refetchOnReconnect?: unknown } };

  function makeWrapper(qc: QueryClient) {
    return function Wrapper({ children }: { children: React.ReactNode }) {
      return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    };
  }

  beforeEach(() => {
    (queries.getFixturesByLeagueAndRound as jest.Mock).mockResolvedValue([]);
    (queries.getNextFixtureRoundForLeague as jest.Mock).mockResolvedValue('G1');
  });

  it("useFixtures usa l'override refetchIntervalMs custom", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } } });
    const wrapper = makeWrapper(qc);

    renderHook(() => useFixtures('1', 'R1', { refetchIntervalMs: 1234 }), { wrapper });

    await waitFor(() => {
      const q = qc.getQueryCache().find({ queryKey: QK.fixtures('1', 'R1') }) as QueryWithOptions | undefined;
      expect(q).toBeTruthy();
      expect(q?.options?.refetchInterval).toBe(1234);
    });
  });

  it('useFixtures accetta refetchInterval disabilitato', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } } });
    const wrapper = makeWrapper(qc);

    renderHook(() => useFixtures('1', 'R1', { refetchIntervalMs: false }), { wrapper });

    await waitFor(() => {
      const q = qc.getQueryCache().find({ queryKey: QK.fixtures('1', 'R1') }) as QueryWithOptions | undefined;
      expect(q).toBeTruthy();
      expect(q?.options?.refetchInterval).toBe(false);
    });
  });

  it('useDefaultRound disabilita refetchInterval quando enabled=false', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } } });
    const wrapper = makeWrapper(qc);

    renderHook(() => useDefaultRound('1', { enabled: false }), { wrapper });

    await waitFor(() => {
      const q = qc.getQueryCache().find({ queryKey: QK.defaultRound('1') }) as QueryWithOptions | undefined;
      expect(q).toBeTruthy();
      expect(q?.options?.refetchInterval).toBe(false);
      expect(q?.options?.refetchOnReconnect).toBe(true);
    });
  });
});
