// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchPlayerStatsAggregates.test.ts
// Descrizione: Test fetchPlayerStatsAggregates.
// Responsabilita: Coprire single-rpc, fallback tabelle e gestione errori.

import { logger } from '@/core/logger/logger';
import { mapSupabaseError } from '@/core/supabase';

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
  mapSupabaseError: jest.fn((err: { code?: string }) => ({ code: err?.code ?? 'unknown' })),
}));

type AggClientInput = {
  rpcData?: unknown;
  rpcError?: unknown;
  rpcThrows?: unknown;
  tableData?: Record<string, unknown[]>;
  tableErrors?: Record<string, unknown>;
  eqCalls?: Array<{ table: string; column: string; value: number }>;
};

function makeAggClient(input: AggClientInput) {
  type TableQueryMock = {
    eq: jest.Mock<TableQueryMock, [string, number]>;
    abortSignal: jest.Mock<Promise<{ data: unknown[]; error: unknown }>, [AbortSignal]>;
  };

  return {
    rpc: jest.fn(() => ({
      abortSignal: jest.fn(async () => {
        if (input.rpcThrows) throw input.rpcThrows;
        return { data: input.rpcData ?? [], error: input.rpcError ?? null };
      }),
    })),
    from: jest.fn((table: string) => ({
      select: jest.fn(() => ({
        in: jest.fn(() => {
          const chain = {} as TableQueryMock;
          chain.eq = jest.fn((column: string, value: number) => {
            input.eqCalls?.push({ table, column, value });
            return chain;
          });
          chain.abortSignal = jest.fn(async (_signal: AbortSignal) => ({
            data: input.tableData?.[table] ?? [],
            error: input.tableErrors?.[table] ?? null,
          }));
          return chain;
        }),
      })),
    })),
  };
}

describe('fetchPlayerStatsAggregates', () => {
  const mapSupabaseErrorMock = mapSupabaseError as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns empty map for empty ids', async () => {
    expect(await fetchPlayerStatsAggregates([])).toEqual({});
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

  test('scopes fallback table queries to league and season without calling unscoped rpc', async () => {
    const eqCalls: Array<{ table: string; column: string; value: number }> = [];
    const client = makeAggClient({
      eqCalls,
      tableData: {
        player_home_stats: [{ player_id: 1, fouls_avg: 2, fouls_drawn_avg: 3, tackles_avg: 4 }],
      },
    });

    const out = await fetchPlayerStatsAggregates(
      [1],
      { leagueId: 390, seasonId: 2026 },
      undefined,
      client as never,
    );

    expect(client.rpc).not.toHaveBeenCalled();
    expect(out[1]).toEqual(expect.objectContaining({ home_fouls_avg: 2 }));
    expect(eqCalls).toEqual([
      { table: 'player_home_stats', column: 'league_id', value: 390 },
      { table: 'player_home_stats', column: 'season_id', value: 2026 },
      { table: 'player_away_stats', column: 'league_id', value: 390 },
      { table: 'player_away_stats', column: 'season_id', value: 2026 },
      { table: 'player_home_stats_per90', column: 'league_id', value: 390 },
      { table: 'player_home_stats_per90', column: 'season_id', value: 2026 },
      { table: 'player_away_stats_per90', column: 'league_id', value: 390 },
      { table: 'player_away_stats_per90', column: 'season_id', value: 2026 },
    ]);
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
