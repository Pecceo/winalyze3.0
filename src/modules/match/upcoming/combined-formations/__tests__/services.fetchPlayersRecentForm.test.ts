// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchPlayersRecentForm.test.ts
// Descrizione: Test fetchPlayersRecentForm (RPC forma recente).
// Responsabilità: Coprire success (grouping+ordinamento), payload invalido ed errori.

import { logger } from '@/core/logger/logger';

import { fetchPlayersRecentForm } from '../services/fetchPlayersRecentForm';

jest.mock('@/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

function makeRpcClient(input: { data?: unknown; error?: unknown; throwError?: unknown }) {
  return {
    rpc: jest.fn(() => ({
      abortSignal: jest.fn(async () => {
        if (input.throwError) throw input.throwError;
        return { data: input.data ?? [], error: input.error ?? null };
      }),
    })),
  };
}

const row = (playerId: number, date: string, fouls: number) => ({
  player_id: playerId,
  position_id: 26,
  fixture_id: 1000 + fouls,
  fixture_date: date,
  is_home: true,
  minutes_played: 90,
  fouls,
  fouls_drawn: 1,
  tackles: 2,
  yellow_cards: 0,
  red_cards: 0,
});

describe('fetchPlayersRecentForm', () => {
  beforeEach(() => jest.clearAllMocks());

  test('returns empty map when no valid ids', async () => {
    const out = await fetchPlayersRecentForm(['x'], 10, undefined, makeRpcClient({}) as never);
    expect(out).toEqual({});
  });

  test('groups rows per player, most recent first', async () => {
    const client = makeRpcClient({
      data: [
        row(1, '2026-05-01T00:00:00Z', 1),
        row(1, '2026-06-01T00:00:00Z', 2),
        row(2, '2026-06-10T00:00:00Z', 3),
      ],
    });
    const out = await fetchPlayersRecentForm([1, 2], 10, undefined, client as never);
    expect(Object.keys(out).sort()).toEqual(['1', '2']);
    expect(out['1']).toHaveLength(2);
    expect(out['1'][0].fixture_date).toBe('2026-06-01T00:00:00Z');
    expect(out['2'][0].fouls).toBe(3);
    expect(logger.info).toHaveBeenCalled();
  });

  test('returns empty map on invalid payload', async () => {
    const client = makeRpcClient({ data: [{ bad: true }] });
    const out = await fetchPlayersRecentForm([1], 10, undefined, client as never);
    expect(out).toEqual({});
    expect(logger.warn).toHaveBeenCalled();
  });

  test('returns empty map on rpc error and abort', async () => {
    const errClient = makeRpcClient({ error: new Error('boom') });
    expect(await fetchPlayersRecentForm([1], 10, undefined, errClient as never)).toEqual({});
    expect(logger.error).toHaveBeenCalled();

    const abortClient = makeRpcClient({ throwError: { name: 'AbortError' } });
    expect(await fetchPlayersRecentForm([1], 10, undefined, abortClient as never)).toEqual({});
  });
});
