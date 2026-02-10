// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchLineupsWithPlayers.test.ts
// Descrizione: Test fetchLineupsWithPlayers (official lineups).
// Responsabilita: Coprire success, invalid/no-supabase e gestione errori.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient } from '@/core/supabase';

import { fetchLineupsWithPlayers } from '../../combined-formations/services/fetchLineupsWithPlayers';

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

type LineupsClientInput = {
  data?: unknown;
  error?: unknown;
  throwError?: unknown;
};

function makeLineupsClient(input: LineupsClientInput) {
  return {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          abortSignal: jest.fn(async () => {
            if (input.throwError) throw input.throwError;
            return { data: input.data ?? [], error: input.error ?? null };
          }),
        })),
      })),
    })),
  };
}

describe('fetchLineupsWithPlayers', () => {
  const getSupabaseClientMock = getSupabaseClient as jest.Mock;
  const trackMock = track as jest.Mock;
  const loggerErrorMock = logger.error as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('returns noOfficial when supabase client is missing', async () => {
    getSupabaseClientMock.mockReturnValue(null);
    const out = await fetchLineupsWithPlayers(10);
    expect(out).toEqual({ ok: true, data: [], noOfficial: true });
    expect(trackMock).toHaveBeenCalledWith('Match.PreMatch.Combined.Fetch.Error', {
      code: 'NO_SUPABASE',
    });
  });

  test('returns noOfficial for invalid fixture id', async () => {
    const out = await fetchLineupsWithPlayers(
      'not-a-number',
      undefined,
      makeLineupsClient({}) as never,
    );
    expect(out).toEqual({ ok: true, data: [], noOfficial: true });
  });

  test('returns parsed official lineup rows on success', async () => {
    const data = [
      {
        fixture_id: 10,
        team_id: 'H',
        player_id: '1',
        formation_field: '4-3-3#2-1',
        player: { id: '1', display_name: 'Mario', jersey: 9, image_path: null, team_id: 'H' },
      },
    ];
    const out = await fetchLineupsWithPlayers(10, undefined, makeLineupsClient({ data }) as never);
    expect(out.ok).toBe(true);
    expect(out.noOfficial).toBe(false);
    expect(out.data.length).toBe(1);
    expect(logger.info).toHaveBeenCalled();
  });

  test('returns noOfficial for invalid payload (zod fail)', async () => {
    const out = await fetchLineupsWithPlayers(
      10,
      undefined,
      makeLineupsClient({ data: [{ foo: 'bar' }] }) as never,
    );
    expect(out).toEqual({ ok: true, data: [], noOfficial: true });
    expect(logger.warn).toHaveBeenCalled();
  });

  test('returns aborted response on AbortError', async () => {
    const out = await fetchLineupsWithPlayers(
      10,
      undefined,
      makeLineupsClient({ throwError: { name: 'AbortError' } }) as never,
    );
    expect(out).toEqual({ ok: false, data: [], noOfficial: true, error: 'aborted' });
  });

  test('returns error response on generic failure', async () => {
    const out = await fetchLineupsWithPlayers(
      10,
      undefined,
      makeLineupsClient({ throwError: new Error('boom') }) as never,
    );
    expect(out.ok).toBe(false);
    expect(out.noOfficial).toBe(true);
    expect(out.error).toContain('boom');
    expect(loggerErrorMock).toHaveBeenCalled();
  });
});
