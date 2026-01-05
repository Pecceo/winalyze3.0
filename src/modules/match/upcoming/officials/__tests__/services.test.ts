// File: src/modules/match/upcoming/officials/__tests__/services.test.ts
// Descrizione: Test unitari per i servizi principali del modulo officials.
// Responsabilità: Validare esiti happy-path ed error handling con mock di Supabase.
// Utilizzo: eseguiti tramite script test:match-upcoming-officials.

import { fetchUnavailablePlayers } from '../services/fetchUnavailablePlayers';

// Mock logger per silenziare output
jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

// Helper per creare un mock chain di supabase.from().select().eq().abortSignal()
function makeChain(result: { data: unknown; error: unknown }) {
  return {
    select: () => ({
      eq: () => ({ abortSignal: () => Promise.resolve(result) }),
    }),
  } as unknown as { select: () => { eq: () => { abortSignal: () => Promise<unknown> } } };
}

describe('Officials services', () => {
  type LineupsResult = { ok: boolean; data: unknown[]; noOfficial?: boolean; error?: string };
  type FrequentResult = { home: unknown[]; away: unknown[] };
  type PlayerStats = Array<{ rating?: number | null }>;
  type Unavailables = Array<{ player: { display_name?: string | null } }>;
  afterEach(() => {
    jest.resetModules();
  });

  describe('fetchLineupsWithPlayers', () => {
    it('ritorna noOfficial=true quando non ci sono righe', async () => {
      jest.doMock('@/core/supabase', () => ({
        supabase: { from: () => makeChain({ data: [], error: null }) },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchLineupsWithPlayers');
        res = mod.fetchLineupsWithPlayers('fx1');
      });
      res = await (res as Promise<unknown>);
      const out = res as LineupsResult;
      expect(out.ok).toBe(true);
      expect(out.noOfficial).toBe(true);
      expect(Array.isArray(out.data)).toBe(true);
    });

    it('ritorna ok=false su errore supabase', async () => {
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({
                abortSignal: () => Promise.resolve({ data: null, error: new Error('boom') }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchLineupsWithPlayers');
        res = mod.fetchLineupsWithPlayers('fx2');
      });
      res = await (res as Promise<unknown>);
      const out = res as LineupsResult;
      expect(out.ok).toBe(false);
    });

    it('ritorna ok=true, noOfficial=false con righe valide', async () => {
      const row = {
        fixture_id: 'fx',
        team_id: 't1',
        player_id: 'p1',
        formation_field: '1:1',
        captain: false,
        player: { id: 'p1', display_name: 'A', jersey: 9, image_path: null, team_id: 't1' },
      };
      jest.doMock('@/core/supabase', () => ({
        supabase: { from: () => makeChain({ data: [row], error: null }) },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchLineupsWithPlayers');
        res = mod.fetchLineupsWithPlayers('fx3');
      });
      res = await (res as Promise<unknown>);
      const out = res as LineupsResult;
      expect(out.ok).toBe(true);
      expect(out.noOfficial).toBe(false);
      expect(out.data.length).toBe(1);
    });
  });

  describe('fetchFrequentLineups', () => {
    it('ritorna {} con array vuoti quando zod invalido', async () => {
      // Dati con formato errato per triggerare invalidazione
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({
                abortSignal: () => Promise.resolve({ data: [{ bad: 'shape' }], error: null }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchFrequentLineups');
        res = mod.fetchFrequentLineups('h1', 'a1');
      });
      res = await (res as Promise<unknown>);
      const out = res as FrequentResult;
      expect(out.home).toEqual([]);
      expect(out.away).toEqual([]);
    });

    it('ritorna home/away con righe valide', async () => {
      const row = { team_id: 't1', player_id: 'p1', formation_field: '1:1', player: { id: 'p1' } };
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: (k: string, v: string) => ({
                abortSignal: () =>
                  Promise.resolve({ data: v === 'h1' ? [row] : [row], error: null }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchFrequentLineups');
        res = mod.fetchFrequentLineups('h1', 'a1');
      });
      res = await (res as Promise<unknown>);
      const out = res as FrequentResult;
      expect(out.home.length).toBe(1);
      expect(out.away.length).toBe(1);
    });
  });

  describe('fetchPlayerStatsForMatch', () => {
    it('rilancia su errore supabase', async () => {
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({
                abortSignal: () => Promise.resolve({ data: null, error: new Error('x') }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchPlayerStatsForMatch');
        res = mod.fetchPlayerStatsForMatch('fx');
      });
      await expect(res as Promise<unknown>).rejects.toThrow('x');
    });

    it('ritorna righe valide (con filtro player)', async () => {
      const row = {
        fixture_id: 'fx',
        player_id: 'p1',
        rating: 7.2,
        goals: 1,
        assist: 0,
        minutes_played: 90,
      };
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({
                eq: () => ({ abortSignal: () => Promise.resolve({ data: [row], error: null }) }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchPlayerStatsForMatch');
        res = mod.fetchPlayerStatsForMatch('fx', 'p1');
      });
      res = await (res as Promise<unknown>);
      const out = res as PlayerStats;
      expect(out.length).toBe(1);
      expect(out[0].rating).toBe(7.2);
    });
  });

  describe('fetchUnavailablePlayers', () => {
    it('ritorna [] se matchId assente', async () => {
      const res = await fetchUnavailablePlayers(undefined);
      expect(res).toEqual([]);
    });

    it('rilancia su errore supabase', async () => {
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({
                abortSignal: () => Promise.resolve({ data: null, error: new Error('bad') }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchUnavailablePlayers');
        res = mod.fetchUnavailablePlayers('fx');
      });
      await expect(res as Promise<unknown>).rejects.toThrow('bad');
    });

    it('ritorna [] su zod invalido', async () => {
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({
                abortSignal: () => Promise.resolve({ data: [{ wrong: true }], error: null }),
              }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchUnavailablePlayers');
        res = mod.fetchUnavailablePlayers('fx');
      });
      res = await (res as Promise<unknown>);
      expect(res).toEqual([]);
    });

    it('ritorna righe valide', async () => {
      const row = {
        id: 's1',
        fixture_id: 'fx',
        team_id: 't1',
        player_id: 'p1',
        type_id: 1,
        type: { id: 1, name: 'Infortunio' },
        player: {
          id: 'p1',
          display_name: 'Player 1',
          jersey: null,
          image_path: null,
          team_id: 't1',
        },
      };
      jest.doMock('@/core/supabase', () => ({
        supabase: {
          from: () => ({
            select: () => ({
              eq: () => ({ abortSignal: () => Promise.resolve({ data: [row], error: null }) }),
            }),
          }),
        },
      }));
      let res: unknown;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const mod = require('../services/fetchUnavailablePlayers');
        res = mod.fetchUnavailablePlayers('fx');
      });
      res = await (res as Promise<unknown>);
      const out = res as Unavailables;
      expect(out).toHaveLength(1);
      expect(out[0].player.display_name).toBe('Player 1');
    });
  });
});

