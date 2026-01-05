// File: src/modules/leagues/matchday/__tests__/useMatchdayMatches.test.ts
// Smoke tests for hooks useRounds and useFixtures.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { PropsWithChildren, createElement } from 'react';

import { useFixtures, useRounds } from '../hooks/useMatchdayMatches';
import * as queries from '../services/queries';

jest.mock('../services/queries');

function Wrapper({ children }: PropsWithChildren) {
  const qc = new QueryClient();
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe('leagues/matchday hooks', () => {
  test('useRounds returns data', async () => {
    (queries.getRoundsByLeague as jest.Mock).mockResolvedValueOnce(['Giornata 1', 'Giornata 2']);
    const { result } = renderHook(() => useRounds('1'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual(['Giornata 1', 'Giornata 2']);
  });

  test('useFixtures returns empty', async () => {
    (queries.getFixturesByLeagueAndRound as jest.Mock).mockResolvedValueOnce([]);
    const { result } = renderHook(() => useFixtures('1', 'Giornata 1'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([]);
  });
});
