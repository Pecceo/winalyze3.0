// File: src/modules/match/upcoming/headtohead/__tests__/getBaselineMatches.test.ts
// Descrizione: Test del servizio di forma recente con client Supabase simulato.
// Responsabilità: Verificare che teamWasHome rifletta il ruolo di ciascun lato della baseline.
// Utilizzo: Regressione sul servizio getBaselineMatches.

import { getBaselineMatches } from '../services/getBaselineMatches';

type Row = Record<string, unknown>;

const makeClient = (tables: Record<string, Row[]>) =>
  ({
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      const self = () => chain;
      chain.select = self;
      chain.eq = self;
      chain.in = self;
      chain.not = self;
      chain.lt = self;
      chain.order = self;
      chain.limit = self;
      chain.abortSignal = () => Promise.resolve({ data: tables[table] ?? [], error: null });
      chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
        resolve({ data: tables[table] ?? [], error: null });
      return chain;
    },
  }) as never;

describe('getBaselineMatches()', () => {
  it('imposta teamWasHome per ciascun lato: true in casa, false in trasferta', async () => {
    const client = makeClient({
      fixtures: [
        {
          id: 1,
          date: '2024-05-01T00:00:00Z',
          score_home: 3,
          score_away: 0,
          ht_home: 1,
          ht_away: 0,
        },
      ],
      match_statistics: [],
    });

    const result = await getBaselineMatches({
      homeTeamId: '10',
      awayTeamId: '20',
      client,
    });

    expect(result.home).toHaveLength(1);
    expect(result.home[0]?.teamWasHome).toBe(true);
    expect(result.away).toHaveLength(1);
    expect(result.away[0]?.teamWasHome).toBe(false);
  });
});
