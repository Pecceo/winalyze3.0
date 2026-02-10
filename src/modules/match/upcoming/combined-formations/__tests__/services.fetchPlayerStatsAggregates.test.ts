// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchPlayerStatsAggregates.test.ts
// Descrizione: Test fetchPlayerStatsAggregates.
// Responsabilita: Coprire single-rpc, fallback tabelle e gestione errori.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, mapSupabaseError } from '@/core/supabase';

import { fetchPlayerStatsAggregates } from '../../combined-formations/services/fetchPlayerStatsAggregates';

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

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(),
  mapSupabaseError: jest.fn((err: { code?: string }) => ({ code: err?.code ?? 'unknown' })),
}));

type AggClientInput = {
  rpcData?: unknown;
  rpcError?: unknown;
  rpcThrows?: unknown;
  tableData?: Record<string, unknown[]>;
  tableErrors?: Record<string, unknown>;
};

function makeAggClient(input: AggClientInput) {
  return {
    rpc: jest.fn(() => ({
      abortSignal: jest.fn(async () => {
        if (input.rpcThrows) throw input.rpcThrows;
        return { data: input.rpcData ?? [], error: input.rpcError ?? null };
      }),
    })),
    from: jest.fn((table: string) => ({
      select: jest.fn(() => ({
        in: jest.fn(() => ({
          abortSignal: jest.fn(async () => ({
            data: input.tableData?.[table] ?? [],
            error: input.tableErrors?.[table] ?? null,
          })),
        })),
      })),
    })),
  };
}

describe('fetchPlayerStatsAggregates', () => {
  const getSupabaseClientMock = getSupabaseClient as jest.Mock;
  const mapSupabaseErrorMock = mapSupabaseError as jest.Mock;
  const trackMock = track as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns empty map for empty ids or missing supabase', async () => {
    expect(await fetchPlayerStatsAggregates([])).toEqual({});

    getSupabaseClientMock.mockReturnValue(null);
    const out = await fetchPlayerStatsAggregates([1, 2]);
    expect(out).toEqual({});
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Combined.Aggregates.Fetch.Error', {
      code: 'NO_SUPABASE',
    });
  });

  test('uses single rpc call when available', async () => {
    const client = makeAggClient({
      rpcData: [
        {
          player_id: 1,
          home_fouls_avg: 1.2,
          away_fouls_avg: 1.1,
          home_tackles_per90: 2.3,
        },
      ],
    });

    const out = await fetchPlayerStatsAggregates([1, '1', 2], undefined, client as never);
    expect(out[1]).toEqual(
      expect.objectContaining({
        home_fouls_avg: 1.2,
        away_fouls_avg: 1.1,
        home_tackles_per90: 2.3,
      }),
    );
    expect(logger.info).toHaveBeenCalledWith(
      'Match.PreMatch.Combined.Aggregates.SingleCall.Success',
      expect.any(Object),
    );
  });

  test('falls back to table queries when rpc is unavailable', async () => {
    const client = makeAggClient({
      rpcThrows: new Error('rpc missing'),
      tableData: {
        player_home_stats: [{ player_id: 1, fouls_avg: 2, fouls_drawn_avg: 3, tackles_avg: 4 }],
        player_away_stats: [{ player_id: 1, fouls_avg: 1, fouls_drawn_avg: 2, tackles_avg: 3 }],
        player_home_stats_per90: [
          { player_id: 1, fouls_per90: 1.1, fouls_drawn_per90: 1.2, tackles_per90: 1.3 },
        ],
        player_away_stats_per90: [
          { player_id: 1, fouls_per90: 0.9, fouls_drawn_per90: 1.0, tackles_per90: 1.1 },
        ],
      },
    });

    const out = await fetchPlayerStatsAggregates([1], undefined, client as never);
    expect(out[1]).toEqual(
      expect.objectContaining({
        home_fouls_avg: 2,
        away_fouls_avg: 1,
        home_fouls_per90: 1.1,
        away_tackles_per90: 1.1,
      }),
    );
    expect(logger.warn).toHaveBeenCalledWith(
      'Match.PreMatch.Combined.Aggregates.SingleCall.Fallback',
      expect.any(Object),
    );
  });

  test('ignores soft table errors and returns partial map', async () => {
    mapSupabaseErrorMock.mockImplementation((err: { code?: string }) => ({
      code: err?.code === 'PGRST116' ? 'relation-missing' : 'unknown',
    }));
    const client = makeAggClient({
      rpcThrows: new Error('rpc down'),
      tableData: {
        player_home_stats: [
          { player_id: 7, fouls_avg: 2, fouls_drawn_avg: null, tackles_avg: null },
        ],
      },
      tableErrors: {
        player_away_stats: { code: 'PGRST116' },
      },
    });

    const out = await fetchPlayerStatsAggregates([7], undefined, client as never);
    expect(out[7]).toEqual(expect.objectContaining({ home_fouls_avg: 2 }));
    expect(mapSupabaseErrorMock).toHaveBeenCalled();
  });

  test('returns empty map for hard/abort errors in fallback phase', async () => {
    mapSupabaseErrorMock.mockImplementation(() => ({ code: 'unexpected' }));
    const hardErrClient = makeAggClient({
      rpcThrows: new Error('rpc down'),
      tableErrors: { player_home_stats: { code: 'X' } },
    });
    const hardOut = await fetchPlayerStatsAggregates([9], undefined, hardErrClient as never);
    expect(hardOut).toEqual({});
    expect(logger.error).toHaveBeenCalled();

    const abortClient = makeAggClient({
      rpcThrows: { name: 'AbortError' },
    });
    const abortOut = await fetchPlayerStatsAggregates([9], undefined, abortClient as never);
    expect(abortOut).toEqual({});
  });
});
