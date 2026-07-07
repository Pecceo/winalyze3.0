import { act, renderHook, waitFor } from '@testing-library/react-native';

import { isLeaguesPredictionsEnabled } from '@/core/flags';
import {
  useDefaultRound,
  useFixtures,
  useRounds,
} from '@/modules/leagues/matchday/hooks/useMatchdayMatches';

import {
  resetLeaguePredictionsBackfillStateForTests,
  useLeaguePredictions,
} from '../hooks/useLeaguePredictions';
import { mapPredictionFixtures } from '../services/schemas';

jest.mock('@/core/flags', () => ({
  isLeaguesPredictionsEnabled: jest.fn(),
}));
jest.mock('@/modules/leagues/matchday/hooks/useMatchdayMatches', () => ({
  useRounds: jest.fn(),
  useDefaultRound: jest.fn(),
  useFixtures: jest.fn(),
}));
jest.mock('../services/schemas', () => ({
  mapPredictionFixtures: jest.fn((rows: unknown[]) => rows),
}));

type QueryMock<T> = {
  data: T;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: jest.Mock<Promise<unknown>, []>;
};

function queryMock<T>(data: T, overrides?: Partial<QueryMock<T>>): QueryMock<T> {
  return {
    data,
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: jest.fn(async () => ({ data })),
    ...overrides,
  };
}

describe('useLeaguePredictions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetLeaguePredictionsBackfillStateForTests();
    (isLeaguesPredictionsEnabled as jest.Mock).mockReturnValue(true);
    (useRounds as jest.Mock).mockReturnValue(queryMock<string[]>([]));
    (useDefaultRound as jest.Mock).mockReturnValue(queryMock<string | null>(null));
    (useFixtures as jest.Mock).mockReturnValue(queryMock<unknown[]>([]));
    (mapPredictionFixtures as jest.Mock).mockImplementation((rows: unknown[]) => rows);
  });

  test('disables hook when no league id or feature flag is off', () => {
    (isLeaguesPredictionsEnabled as jest.Mock).mockReturnValue(false);
    const noFeature = renderHook(() => useLeaguePredictions('39'));
    const noLeagueId = renderHook(() => useLeaguePredictions(undefined));

    expect(noFeature.result.current.enabled).toBe(false);
    expect(noLeagueId.result.current.enabled).toBe(false);
  });

  test('bootstraps selected round from default round and falls back to first round', async () => {
    (useRounds as jest.Mock).mockReturnValue(queryMock<string[]>(['1', '2']));
    (useDefaultRound as jest.Mock).mockReturnValue(queryMock<string | null>('2'));

    const withDefault = renderHook(() => useLeaguePredictions('39'));
    await waitFor(() => expect(withDefault.result.current.round).toBe('2'));

    (useDefaultRound as jest.Mock).mockReturnValue(queryMock<string | null>(null));
    const fallback = renderHook(() => useLeaguePredictions('39'));
    await waitFor(() => expect(fallback.result.current.round).toBe('1'));
  });

  test('resets selected round when current round is no longer present and exposes neighbours', async () => {
    let rounds = ['1', '2', '3'];
    (useRounds as jest.Mock).mockImplementation(() => queryMock<string[]>(rounds));
    (useDefaultRound as jest.Mock).mockReturnValue(queryMock<string | null>('2'));

    const hook = renderHook(
      ({ leagueId }: { leagueId: string }) => useLeaguePredictions(leagueId),
      { initialProps: { leagueId: '39' } },
    );

    await waitFor(() => expect(hook.result.current.round).toBe('2'));
    expect(hook.result.current.prevRound).toBe('1');
    expect(hook.result.current.nextRound).toBe('3');

    act(() => {
      hook.result.current.setRound('3');
    });
    expect(hook.result.current.round).toBe('3');

    rounds = ['5'];
    hook.rerender({ leagueId: '39' });
    await waitFor(() => expect(hook.result.current.round).toBe('5'));
    expect(hook.result.current.prevRound).toBeUndefined();
    expect(hook.result.current.nextRound).toBeUndefined();
  });

  test('maps fixtures and aggregates refetch without runtime backfill side effects', async () => {
    const roundsRefetch = jest.fn(async () => ({ data: ['1'] }));
    const defaultRoundRefetch = jest.fn(async () => ({ data: '1' }));
    const fixturesRefetch = jest.fn(async () => ({ data: [{ id: 91 }] }));

    (useRounds as jest.Mock).mockReturnValue(
      queryMock<string[]>(['1'], {
        refetch: roundsRefetch,
      }),
    );
    (useDefaultRound as jest.Mock).mockReturnValue(
      queryMock<string | null>('1', {
        refetch: defaultRoundRefetch,
      }),
    );
    (useFixtures as jest.Mock).mockReturnValue(
      queryMock([{ id: 91 }], {
        refetch: fixturesRefetch,
      }),
    );

    const hook = renderHook(() => useLeaguePredictions('39', 2026));

    await waitFor(() => expect(hook.result.current.round).toBe('1'));
    expect(hook.result.current.fixtures).toEqual([{ id: 91 }]);
    expect(mapPredictionFixtures).toHaveBeenCalledWith([{ id: 91 }]);
    expect(useRounds).toHaveBeenCalledWith('39', { enabled: true, seasonId: 2026 });
    expect(useDefaultRound).toHaveBeenCalledWith('39', { enabled: true, seasonId: 2026 });
    expect(useFixtures).toHaveBeenLastCalledWith(
      '39',
      '1',
      expect.objectContaining({
        enabled: true,
        seasonId: 2026,
        roundsHint: ['1'],
      }),
    );

    await act(async () => {
      await hook.result.current.refetch();
    });

    expect(roundsRefetch).toHaveBeenCalledTimes(1);
    expect(defaultRoundRefetch).toHaveBeenCalledTimes(1);
    expect(fixturesRefetch).toHaveBeenCalledTimes(1);
  });
});
