// File: src/modules/leagues/matchday/__tests__/useMatchdayMatches.errors.test.ts
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { PropsWithChildren, createElement } from 'react';

import { useDefaultRound, useFixtures, useRounds } from '../hooks/useMatchdayMatches';
import * as queries from '../services/queries';

jest.mock('../services/queries');

function Wrapper({ children }: PropsWithChildren) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe('leagues/matchday hooks error handling', () => {
  test('useRounds exposes error when fetch fails', async () => {
    (queries.getRoundsByLeague as jest.Mock).mockRejectedValue(new Error('fail-rounds'));
    const { result } = renderHook(() => useRounds('1'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toContain('fail-rounds');
  });

  test('useDefaultRound exposes error when fetch fails', async () => {
    (queries.getNextFixtureRoundForLeague as jest.Mock).mockRejectedValue(
      new Error('fail-default'),
    );
    const { result } = renderHook(() => useDefaultRound('1'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toContain('fail-default');
  });

  test('useFixtures exposes error when fetch fails', async () => {
    (queries.getFixturesByLeagueAndRound as jest.Mock).mockRejectedValue(
      new Error('fail-fixtures'),
    );
    const { result } = renderHook(() => useFixtures('1', 'Giornata 1'), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toContain('fail-fixtures');
  });
});
