import { renderHook, waitFor } from '@testing-library/react-native';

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
import {
  backfillCompletedLeaguePredictions,
  backfillCompletedPredictionsGlobal,
} from '../services/queries';
import { mapPredictionFixtures } from '../services/schemas';

jest.mock('@/core/flags', () => ({
  isLeaguesPredictionsEnabled: jest.fn(),
}));
jest.mock('@/modules/leagues/matchday/hooks/useMatchdayMatches', () => ({
  useRounds: jest.fn(),
  useDefaultRound: jest.fn(),
  useFixtures: jest.fn(),
}));
jest.mock('../services/queries', () => ({
  backfillCompletedLeaguePredictions: jest.fn(async () => ({
    processed: 0,
    generated: 0,
    skipped: 0,
    failed: 0,
  })),
  backfillCompletedPredictionsGlobal: jest.fn(async () => ({
    leagues: 0,
    failedLeagues: 0,
    processed: 0,
    generated: 0,
    skipped: 0,
    failed: 0,
  })),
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

  test('resets selected round when current round is no longer present', async () => {
    let rounds = ['1', '2'];
    (useRounds as jest.Mock).mockImplementation(() => queryMock<string[]>(rounds));
    (useDefaultRound as jest.Mock).mockReturnValue(queryMock<string | null>('2'));

    const hook = renderHook(
      ({ leagueId }: { leagueId: string }) => useLeaguePredictions(leagueId),
      {
        initialProps: { leagueId: '39' },
      },
    );

    await waitFor(() => expect(hook.result.current.round).toBe('2'));

    rounds = ['5'];
    hook.rerender({ leagueId: '39' });
    await waitFor(() => expect(hook.result.current.round).toBe('5'));
  });

  test('triggers global backfill only once across hook mounts', async () => {
    renderHook(() => useLeaguePredictions('39'));
    renderHook(() => useLeaguePredictions('39'));

    await waitFor(() => {
      expect(backfillCompletedPredictionsGlobal).toHaveBeenCalledTimes(1);
    });
  });

  test('retries global backfill on next mount after rejection', async () => {
    (backfillCompletedPredictionsGlobal as jest.Mock)
      .mockRejectedValueOnce(new Error('global-fail'))
      .mockResolvedValueOnce({
        leagues: 1,
        failedLeagues: 0,
        processed: 1,
        generated: 1,
        skipped: 0,
        failed: 0,
      });

    const first = renderHook(() => useLeaguePredictions('39'));
    await waitFor(() => expect(backfillCompletedPredictionsGlobal).toHaveBeenCalledTimes(1));
    first.unmount();

    renderHook(() => useLeaguePredictions('39'));
    await waitFor(() => expect(backfillCompletedPredictionsGlobal).toHaveBeenCalledTimes(2));
  });

  test('triggers per-league backfill with numeric league id and retries after rejection', async () => {
    (backfillCompletedLeaguePredictions as jest.Mock)
      .mockRejectedValueOnce(new Error('league-fail'))
      .mockResolvedValueOnce({
        processed: 2,
        generated: 1,
        skipped: 1,
        failed: 0,
      });

    const first = renderHook(() => useLeaguePredictions('39'));
    await waitFor(() => expect(backfillCompletedLeaguePredictions).toHaveBeenCalledWith(39));
    first.unmount();

    renderHook(() => useLeaguePredictions('39'));
    await waitFor(() => expect(backfillCompletedLeaguePredictions).toHaveBeenCalledTimes(2));
  });
});
