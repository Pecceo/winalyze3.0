// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchFrequentLineups.test.ts
// Descrizione: Test fetchFrequentLineups (fallback formazioni).
// Responsabilita: Coprire success, invalidazione e gestione errori.

import { logger } from '@/core/logger/logger';

import { fetchFrequentLineups } from '../../combined-formations/services/fetchFrequentLineups';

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

type FrequentClientInput = {
  dataByTeam?: Record<number, unknown[]>;
  playersById?: Record<string, unknown>;
  throwError?: unknown;
  playerError?: unknown;
};

function makeFrequentClient(input: FrequentClientInput) {
  return {
    from: jest.fn((table: string) => ({
      select: jest.fn((columns: string) => {
        if (table === 'players') {
          return {
            in: jest.fn((_: string, ids: Array<string | number>) => ({
              abortSignal: jest.fn(async () => {
                if (input.playerError) return { data: null, error: input.playerError };
                return {
                  data: ids
                    .map((id) => input.playersById?.[String(id)])
                    .filter((player) => player !== undefined),
                  error: null,
                };
              }),
            })),
          };
        }

        return {
          eq: jest.fn((_: string, teamId: number) => ({
            abortSignal: jest.fn(async () => {
              if (input.throwError) throw input.throwError;
              return { data: input.dataByTeam?.[teamId] ?? [], error: null, columns };
            }),
          })),
        };
      }),
    })),
  };
}

describe('fetchFrequentLineups', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns empty lists for invalid team ids', async () => {
    const out = await fetchFrequentLineups('x', 'y', undefined, makeFrequentClient({}) as never);
    expect(out).toEqual({ home: [], away: [] });
    expect(logger.warn).toHaveBeenCalled();
  });

  test('returns parsed home/away rows on success', async () => {
    const homeRow = {
      team_id: 10,
      player_id: 1,
      formation_field: '4-3-3#2-1',
    };
    const awayRow = {
      team_id: 20,
      player_id: 2,
      formation_field: '3-5-2#2-1',
    };
    const out = await fetchFrequentLineups(
      10,
      20,
      undefined,
      makeFrequentClient({
        dataByTeam: { 10: [homeRow], 20: [awayRow] },
        playersById: {
          1: { id: 1, display_name: 'Home P', jersey: 4, image_path: null, team_id: 10 },
          2: { id: 2, display_name: 'Away P', jersey: 5, image_path: null, team_id: 20 },
        },
      }) as never,
    );

    expect(out.home.length).toBe(1);
    expect(out.away.length).toBe(1);
    expect(out.home[0]?.player?.display_name).toBe('Home P');
    expect(out.away[0]?.player?.display_name).toBe('Away P');
    expect(logger.info).toHaveBeenCalled();
  });

  test('keeps frequent rows with fallback player labels when player lookup fails', async () => {
    const out = await fetchFrequentLineups(
      10,
      20,
      undefined,
      makeFrequentClient({
        dataByTeam: {
          10: [{ team_id: 10, player_id: 1, formation_field: '4-3-3#2-1' }],
          20: [{ team_id: 20, player_id: 2, formation_field: '3-5-2#2-1' }],
        },
        playerError: { message: 'players unavailable', code: 'PGRST000' },
      }) as never,
    );

    expect(out.home[0]?.player?.display_name).toBe('1');
    expect(out.away[0]?.player?.display_name).toBe('2');
    expect(logger.warn).toHaveBeenCalled();
  });

  test('returns empty lists on zod invalid payload', async () => {
    const out = await fetchFrequentLineups(
      10,
      20,
      undefined,
      makeFrequentClient({ dataByTeam: { 10: [{ bad: true }], 20: [{ bad: true }] } }) as never,
    );
    expect(out).toEqual({ home: [], away: [] });
    expect(logger.warn).toHaveBeenCalled();
  });

  test('returns empty lists on abort/generic errors', async () => {
    const abortOut = await fetchFrequentLineups(
      10,
      20,
      undefined,
      makeFrequentClient({ throwError: { name: 'AbortError' } }) as never,
    );
    expect(abortOut).toEqual({ home: [], away: [] });

    const genericOut = await fetchFrequentLineups(
      10,
      20,
      undefined,
      makeFrequentClient({ throwError: new Error('boom') }) as never,
    );
    expect(genericOut).toEqual({ home: [], away: [] });
    expect(logger.warn).toHaveBeenCalled();
  });
});
