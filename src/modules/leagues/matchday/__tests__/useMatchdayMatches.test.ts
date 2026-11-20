// File: src/modules/leagues/matchday/__tests__/useMatchdayMatches.test.ts
// Smoke tests for hooks useRounds and useFixtures.

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { PropsWithChildren, createElement } from 'react';

import * as matchdayHooks from '../hooks/useMatchdayMatches';
import { useFixtures, useLeagueMatchdayReadModel, useRounds } from '../hooks/useMatchdayMatches';
import * as queries from '../services/queries';

jest.mock('../services/queries');

function Wrapper({ children }: PropsWithChildren) {
  const qc = new QueryClient();
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe('leagues/matchday hooks', () => {
  test('does not expose a matchday odds query', () => {
    expect(matchdayHooks).not.toHaveProperty('useMatchdayOdds');
  });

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

  test('changing read-model round does not expose previous-round data as placeholder', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const wrapper = ({ children }: PropsWithChildren) =>
      createElement(QueryClientProvider, { client: qc }, children);
    const firstModel = {
      rounds: ['1', '2'],
      defaultRound: '1',
      selectedRound: '1',
      fixtures: [{ id: 'round-1' }],
    };
    let resolveSecond!: (value: typeof firstModel) => void;
    (queries.getLeagueMatchday as jest.Mock)
      .mockResolvedValueOnce(firstModel)
      .mockImplementationOnce(() => new Promise((resolve) => (resolveSecond = resolve)));

    const { result, rerender } = renderHook(
      ({ round }: { round: string }) => useLeagueMatchdayReadModel('1', round),
      { initialProps: { round: '1' }, wrapper },
    );

    await waitFor(() => expect(result.current.data).toEqual(firstModel));
    rerender({ round: '2' });

    await waitFor(() => expect(result.current.isFetching).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPlaceholderData).toBe(false);

    resolveSecond({ ...firstModel, selectedRound: '2', fixtures: [{ id: 'round-2' }] });
    await waitFor(() => expect(result.current.data?.selectedRound).toBe('2'));
  });

  test('changing fixture round does not expose previous-round data as placeholder', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
    const wrapper = ({ children }: PropsWithChildren) =>
      createElement(QueryClientProvider, { client: qc }, children);
    let resolveSecond!: (value: Array<{ id: string }>) => void;
    (queries.getFixturesByLeagueAndRound as jest.Mock)
      .mockResolvedValueOnce([{ id: 'round-1' }])
      .mockImplementationOnce(() => new Promise((resolve) => (resolveSecond = resolve)));

    const { result, rerender } = renderHook(
      ({ round }: { round: string }) => useFixtures('1', round),
      { initialProps: { round: '1' }, wrapper },
    );

    await waitFor(() => expect(result.current.data).toEqual([{ id: 'round-1' }]));
    rerender({ round: '2' });

    await waitFor(() => expect(result.current.isFetching).toBe(true));
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPlaceholderData).toBe(false);

    resolveSecond([{ id: 'round-2' }]);
    await waitFor(() => expect(result.current.data).toEqual([{ id: 'round-2' }]));
  });
});
