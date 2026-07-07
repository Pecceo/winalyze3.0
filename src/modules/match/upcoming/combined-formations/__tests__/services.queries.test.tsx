// File: src/modules/match/upcoming/combined-formations/__tests__/services.queries.test.tsx
// Descrizione: Test hook query del modulo combined-formations.
// Responsabilita: Coprire config useQuery, queryFn e side effects track/logger.

import { useQuery } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';

import {
  adaptFrequentLineups,
  adaptOfficialLineups,
} from '../../combined-formations/services/adapters';
import { fetchFrequentLineups } from '../../combined-formations/services/fetchFrequentLineups';
import { fetchLineupsWithPlayers } from '../../combined-formations/services/fetchLineupsWithPlayers';
import { fetchPlayerStatsAggregates } from '../../combined-formations/services/fetchPlayerStatsAggregates';
import {
  useCombinedLineupsQuery,
  useFrequentLineupsQuery,
  useOfficialLineupsQuery,
  usePlayerAggregatesQuery,
} from '../../combined-formations/services/queries';

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
}));

jest.mock('@/core/analytics', () => ({
  track: jest.fn(),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: {
    warn: jest.fn(),
    info: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../../combined-formations/services/fetchLineupsWithPlayers', () => ({
  fetchLineupsWithPlayers: jest.fn(),
}));

jest.mock('../../combined-formations/services/fetchFrequentLineups', () => ({
  fetchFrequentLineups: jest.fn(),
}));

jest.mock('../../combined-formations/services/fetchPlayerStatsAggregates', () => ({
  fetchPlayerStatsAggregates: jest.fn(),
}));

jest.mock('../../combined-formations/services/adapters', () => ({
  adaptOfficialLineups: jest.fn(),
  adaptFrequentLineups: jest.fn(),
}));

type UseQueryOptions = {
  queryKey: unknown;
  queryFn: (arg: { signal?: AbortSignal }) => Promise<unknown>;
  enabled?: boolean;
};

describe('combined-formations queries hooks', () => {
  const useQueryMock = useQuery as jest.Mock;
  const fetchOfficialMock = fetchLineupsWithPlayers as jest.Mock;
  const fetchFrequentMock = fetchFrequentLineups as jest.Mock;
  const fetchAggMock = fetchPlayerStatsAggregates as jest.Mock;
  const adaptOfficialMock = adaptOfficialLineups as jest.Mock;
  const adaptFrequentMock = adaptFrequentLineups as jest.Mock;
  const trackMock = track as jest.Mock;

  let lastOptions: UseQueryOptions;

  beforeEach(() => {
    jest.clearAllMocks();
    useQueryMock.mockImplementation((opts: UseQueryOptions) => {
      lastOptions = opts;
      return { data: null, error: null, isPending: false, isError: false };
    });
  });

  test('useOfficialLineupsQuery config and queryFn branches', async () => {
    fetchOfficialMock.mockResolvedValue({ ok: true, data: [{ id: 1 }], noOfficial: false });
    renderHook(() => useOfficialLineupsQuery(42));

    expect(lastOptions.queryKey).toEqual(['match', 'prematch', 'combined', 'lineups', '42']);
    expect(lastOptions.enabled).toBe(true);
    await expect(lastOptions.queryFn({})).resolves.toEqual({
      ok: true,
      data: [{ id: 1 }],
      noOfficial: false,
    });

    fetchOfficialMock.mockResolvedValue({ ok: false, data: [], noOfficial: true, error: 'bad' });
    await expect(lastOptions.queryFn({})).rejects.toThrow('bad');
  });

  test('useFrequentLineupsQuery config and queryFn', async () => {
    fetchFrequentMock.mockResolvedValue({ home: [{ id: 1 }], away: [{ id: 2 }] });
    renderHook(() => useFrequentLineupsQuery('H', 'A'));

    expect(lastOptions.queryKey).toEqual(['match', 'prematch', 'combined', 'frequent', 'H', 'A']);
    expect(lastOptions.enabled).toBe(true);
    await expect(lastOptions.queryFn({})).resolves.toEqual({
      home: [{ id: 1 }],
      away: [{ id: 2 }],
    });
  });

  test('usePlayerAggregatesQuery hashes ids, calls fetch and logs on error', async () => {
    fetchAggMock.mockResolvedValue({});
    useQueryMock.mockImplementation((opts: UseQueryOptions) => {
      lastOptions = opts;
      return { data: null, error: new Error('agg err'), isPending: false, isError: true };
    });

    renderHook(() => usePlayerAggregatesQuery([2, '1', 2], { leagueId: 390, seasonId: 2026 }));

    expect(lastOptions.queryKey).toEqual([
      'match',
      'prematch',
      'combined',
      'playerAgg',
      390,
      2026,
      '1,2',
    ]);
    await expect(lastOptions.queryFn({})).resolves.toEqual({});
    expect(fetchAggMock).toHaveBeenCalledWith(
      [2, '1', 2],
      { leagueId: 390, seasonId: 2026 },
      undefined,
    );
    expect(logger.warn).toHaveBeenCalledWith(
      'Match.PreMatch.Combined.Aggregates.QueryError',
      expect.any(Object),
    );
  });

  test('useCombinedLineupsQuery queryFn returns official when available', async () => {
    const matchData = { id: 10, season_id: 2026, home_team_id: 'H', away_team_id: 'A' };
    fetchOfficialMock.mockResolvedValue({ ok: true, data: [{ row: 1 }], noOfficial: false });
    adaptOfficialMock.mockReturnValue({ homePlayers: [1], awayPlayers: [2], isOfficial: true });

    renderHook(() => useCombinedLineupsQuery(matchData));
    await expect(lastOptions.queryFn({})).resolves.toEqual({
      normalized: { homePlayers: [1], awayPlayers: [2], isOfficial: true },
      source: 'official',
    });
  });

  test('useCombinedLineupsQuery falls back to frequent and tracks fallback source', async () => {
    const matchData = { id: 10, season_id: 2026, home_team_id: 'H', away_team_id: 'A' };

    fetchOfficialMock.mockResolvedValue({ ok: true, data: [], noOfficial: true });
    fetchFrequentMock.mockResolvedValue({ home: [{ id: 1 }], away: [{ id: 2 }] });
    adaptFrequentMock.mockReturnValue({ homePlayers: [{ id: 1 }], awayPlayers: [{ id: 2 }] });

    useQueryMock.mockImplementation((opts: UseQueryOptions) => {
      lastOptions = opts;
      return {
        data: {
          source: 'frequent',
          normalized: { homePlayers: [{ id: 1 }], awayPlayers: [{ id: 2 }] },
        },
        error: null,
        isPending: false,
        isError: false,
      };
    });

    renderHook(() => useCombinedLineupsQuery(matchData));
    await expect(lastOptions.queryFn({})).resolves.toEqual({
      normalized: { homePlayers: [{ id: 1 }], awayPlayers: [{ id: 2 }] },
      source: 'frequent',
    });

    await waitFor(() => {
      expect(trackMock).toHaveBeenCalledWith(
        'Match.PreMatch.Combined.FallbackToFrequent',
        expect.objectContaining({ matchId: 10, seasonId: 2026 }),
      );
    });
  });

  test('useCombinedLineupsQuery throws for missing/unavailable lineups and logs query error', async () => {
    const matchData = { id: 10, home_team_id: 'H', away_team_id: 'A' };

    fetchOfficialMock.mockResolvedValue({ ok: true, data: [], noOfficial: true });
    fetchFrequentMock.mockResolvedValue({ home: [], away: [] });
    adaptFrequentMock.mockReturnValue(null);

    useQueryMock.mockImplementation((opts: UseQueryOptions) => {
      lastOptions = opts;
      return {
        data: null,
        error: new Error('lineups_unavailable'),
        isPending: false,
        isError: true,
      };
    });

    renderHook(() => useCombinedLineupsQuery(matchData));
    await expect(lastOptions.queryFn({})).rejects.toThrow('lineups_unavailable');

    await waitFor(() => {
      expect(logger.warn).toHaveBeenCalledWith(
        'Match.PreMatch.Combined.Fetch.Error',
        expect.objectContaining({ matchId: 10, homeId: 'H', awayId: 'A' }),
      );
    });
  });

  test('useCombinedLineupsQuery throws missing_match when ids are absent', async () => {
    renderHook(() =>
      useCombinedLineupsQuery({
        id: 'x',
        home_team_id: '' as unknown as number,
        away_team_id: '' as unknown as number,
      }),
    );

    await expect(lastOptions.queryFn({})).rejects.toThrow('missing_match');
  });
});
