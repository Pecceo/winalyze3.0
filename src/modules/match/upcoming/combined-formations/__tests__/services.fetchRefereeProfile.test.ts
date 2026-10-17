// File: src/modules/match/upcoming/combined-formations/__tests__/services.fetchRefereeProfile.test.ts
// Descrizione: Test fetchRefereeProfile (arbitro designato + medie lega).
// Responsabilità: Coprire non designato, success con medie e fallback globali, errori.

import {
  GLOBAL_MEAN_YELLOWS_PER_MATCH,
  fetchRefereeProfile,
} from '../services/fetchRefereeProfile';

jest.mock('@/core/logger/logger', () => ({
  logger: { warn: jest.fn(), info: jest.fn(), error: jest.fn() },
}));

type ClientInput = {
  fixtureRow?: unknown;
  statsRows?: unknown[];
  fixtureError?: unknown;
  statsError?: unknown;
};

function makeClient(input: ClientInput) {
  return {
    from: jest.fn((table: string) => ({
      select: jest.fn(() => {
        if (table === 'fixtures') {
          return {
            eq: jest.fn(() => ({
              abortSignal: jest.fn(async () => ({
                data: input.fixtureError ? null : [input.fixtureRow],
                error: input.fixtureError ?? null,
              })),
            })),
          };
        }
        return {
          eq: jest.fn(() => ({
            eq: jest.fn(() => ({
              abortSignal: jest.fn(async () => ({
                data: input.statsError ? null : (input.statsRows ?? []),
                error: input.statsError ?? null,
              })),
            })),
          })),
        };
      }),
    })),
  };
}

describe('fetchRefereeProfile', () => {
  test('returns null when referee not assigned', async () => {
    const client = makeClient({ fixtureRow: { referee_id: null, referee: null } });
    const out = await fetchRefereeProfile(1, 10, 20, undefined, client as never);
    expect(out).toBeNull();
  });

  test('returns profile with own means and league means', async () => {
    const client = makeClient({
      fixtureRow: {
        referee_id: 7,
        referee: { id: 7, display_name: 'M. Guida', image_path: 'img' },
      },
      statsRows: [
        {
          referee_id: 7,
          matches_count: 10,
          avg_yellow_cards_per_match: 5.0,
          avg_fouls_per_match: 26,
        },
        {
          referee_id: 8,
          matches_count: 10,
          avg_yellow_cards_per_match: 3.0,
          avg_fouls_per_match: 22,
        },
      ],
    });
    const out = await fetchRefereeProfile(1, 10, 20, undefined, client as never);
    expect(out).not.toBeNull();
    expect(out?.name).toBe('M. Guida');
    expect(out?.yellowsPerMatch).toBe(5.0);
    expect(out?.leagueYellowsPerMatch).toBe(4.0);
    expect(out?.matchesCount).toBe(10);
  });

  test('falls back to global means when league rows missing', async () => {
    const client = makeClient({
      fixtureRow: { referee_id: 7, referee: { id: 7, display_name: 'X' } },
      statsRows: [],
    });
    const out = await fetchRefereeProfile(1, 10, 20, undefined, client as never);
    expect(out?.leagueYellowsPerMatch).toBe(GLOBAL_MEAN_YELLOWS_PER_MATCH);
    expect(out?.yellowsPerMatch).toBeNull();
  });

  test('returns null on fixture error or invalid match id', async () => {
    expect(await fetchRefereeProfile('x', 10, 20)).toBeNull();
    const client = makeClient({ fixtureError: new Error('boom') });
    expect(await fetchRefereeProfile(1, 10, 20, undefined, client as never)).toBeNull();
  });
});
