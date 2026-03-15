// File: src/modules/leagues/matchday/__tests__/queries.fixtures.test.ts
// Copre getFixturesByLeagueAndRound e getRoundsByLeague con scenari empty/invalid e id non numerico.

import {
  getFixturesByLeagueAndRound,
  getRoundsByLeague,
  type SupabaseClientType,
} from '../services/queries';

jest.mock('@/src/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/src/core/logger/logger', () => ({
  logger: { warn: jest.fn(), error: jest.fn(), info: jest.fn() },
}));

const { track } = jest.requireMock('@/src/core/analytics') as { track: jest.Mock };

function makeSupabaseMock(responses: Array<{ data?: unknown; error?: unknown }>) {
  let idx = 0;
  const builder = {
    select: () => builder,
    eq: () => builder,
    order: () => Promise.resolve(responses[idx++] ?? { data: [], error: null }),
  } as const;
  return {
    from: () => builder,
  } as const;
}

describe('queries fixtures/rounds', () => {
  beforeEach(() => {
    track.mockClear();
  });

  it('getFixturesByLeagueAndRound traccia Fetch.Empty e InvalidRow se tutte le righe sono invalide', async () => {
    const mockSupabase = makeSupabaseMock([
      {
        data: [{ id: null, league_id: 1, round: 'R1', date: null, status: null }],
      },
    ]);

    const fixtures = await getFixturesByLeagueAndRound('1', 'R1', {
      client: mockSupabase as unknown as SupabaseClientType,
    });

    expect(fixtures).toEqual([]);
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fixtures.InvalidRow', expect.any(Object));
    expect(track).toHaveBeenCalledWith('Leagues.Matchday.Fetch.Empty', expect.any(Object));
  });

  it('getRoundsByLeague ritorna [] se leagueId non è numerico', async () => {
    const result = await getRoundsByLeague('abc', { client: {} as SupabaseClientType });
    expect(result).toEqual([]);
  });

  it('getRoundsByLeague in domestic_cup usa name_round con ordine data crescente', async () => {
    const mockSupabase = makeSupabaseMock([
      {
        data: [
          { round: '5', name_round: 'Quarti di finale', date: '2025-01-10T20:00:00.000Z' },
          { round: '4', name_round: 'Ottavi di finale', date: '2024-12-10T20:00:00.000Z' },
          { round: '5', name_round: 'Quarti di finale', date: '2025-01-11T20:00:00.000Z' },
        ],
      },
    ]);

    const rounds = await getRoundsByLeague('1', {
      client: mockSupabase as unknown as SupabaseClientType,
      mode: 'domestic_cup',
    });

    expect(rounds).toEqual(['Ottavi di finale', 'Quarti di finale']);
  });
});
