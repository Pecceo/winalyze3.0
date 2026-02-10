// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchFrequentLineups.test.ts
// Descrizione: Test fetchFrequentLineups (fallback formazioni).
// Responsabilita: Coprire success/no-supabase/invalid/error.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient } from '@/core/supabase';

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

jest.mock('@/core/supabase', () => ({
  getSupabaseClient: jest.fn(),
}));

type FrequentClientInput = {
  dataByTeam?: Record<number, unknown[]>;
  throwError?: unknown;
};

function makeFrequentClient(input: FrequentClientInput) {
  return {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn((_: string, teamId: number) => ({
          abortSignal: jest.fn(async () => {
            if (input.throwError) throw input.throwError;
            return { data: input.dataByTeam?.[teamId] ?? [], error: null };
          }),
        })),
      })),
    })),
  };
}

describe('fetchFrequentLineups', () => {
  const getSupabaseClientMock = getSupabaseClient as jest.Mock;
  const trackMock = track as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns empty lists when supabase client is missing', async () => {
    getSupabaseClientMock.mockReturnValue(null);
    const out = await fetchFrequentLineups(1, 2);
    expect(out).toEqual({ home: [], away: [] });
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Combined.Frequent.Fetch.Error', {
      code: 'NO_SUPABASE',
    });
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
      player: { id: 1, display_name: 'Home P', jersey: 4, image_path: null, team_id: 10 },
    };
    const awayRow = {
      team_id: 20,
      player_id: 2,
      formation_field: '3-5-2#2-1',
      player: { id: 2, display_name: 'Away P', jersey: 5, image_path: null, team_id: 20 },
    };
    const out = await fetchFrequentLineups(
      10,
      20,
      undefined,
      makeFrequentClient({ dataByTeam: { 10: [homeRow], 20: [awayRow] } }) as never,
    );

    expect(out.home.length).toBe(1);
    expect(out.away.length).toBe(1);
    expect(logger.info).toHaveBeenCalled();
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
    expect(logger.error).toHaveBeenCalled();
  });
});
