// File: src/modules/match/upcoming/headtohead/__tests__/getBaselineMatches.test.ts
// Descrizione: Test del servizio di forma recente con client Supabase simulato.
// Responsabilità: Verificare che teamWasHome rifletta il ruolo di ciascun lato, la colonna
//   interrogata per squadra, l'ordinamento/il limite della query e l'assenza di statistiche
//   quando match_statistics non ha righe.
// Utilizzo: Regressione sul servizio getBaselineMatches.

import { getBaselineMatches } from '../services/getBaselineMatches';

type Row = Record<string, unknown>;
type RecordedCall = { method: string; args: unknown[] };
type FromCall = { table: string; ops: RecordedCall[] };

/** Registra tabella e argomenti di ogni chiamata incatenata per ciascuna from(), così i test
 * possono verificare il contenuto dei filtri e non solo l'ordine/il conteggio delle chiamate. */
const makeClient = (tables: Record<string, Row[]>) => {
  const calls: FromCall[] = [];
  const client = {
    from: (table: string) => {
      const ops: RecordedCall[] = [];
      calls.push({ table, ops });
      const chain: Record<string, unknown> = {};
      const record =
        (method: string) =>
        (...args: unknown[]) => {
          ops.push({ method, args });
          return chain;
        };
      chain.select = record('select');
      chain.eq = record('eq');
      chain.in = record('in');
      chain.not = record('not');
      chain.lt = record('lt');
      chain.order = record('order');
      chain.limit = record('limit');
      chain.abortSignal = (...args: unknown[]) => {
        ops.push({ method: 'abortSignal', args });
        return Promise.resolve({ data: tables[table] ?? [], error: null });
      };
      chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
        resolve({ data: tables[table] ?? [], error: null });
      return chain;
    },
  };
  return { client: client as never, calls };
};

describe('getBaselineMatches()', () => {
  it('imposta teamWasHome per ciascun lato e stats: null senza riga match_statistics', async () => {
    const { client } = makeClient({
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
    // nessuna riga in match_statistics per la fixture: stats deve restare null, non {}.
    expect(result.home[0]?.stats).toBeNull();
    expect(result.away[0]?.stats).toBeNull();
  });

  it('interroga home_team_id per il lato casa e away_team_id per il lato trasferta, ordinando per data decrescente con limite 10', async () => {
    const fixtureRow = {
      id: 1,
      date: '2024-05-01T00:00:00Z',
      score_home: 3,
      score_away: 0,
      ht_home: 1,
      ht_away: 0,
    };
    const { client, calls } = makeClient({
      fixtures: [fixtureRow],
      match_statistics: [],
    });

    await getBaselineMatches({ homeTeamId: '10', awayTeamId: '20', client });

    // fetchSide(home) e fetchSide(away) partono in ordine (Promise.all valuta gli argomenti da
    // sinistra a destra ed entrambe le async function girano in sync fino al primo await), quindi
    // le prime due chiamate from('fixtures') sono, nell'ordine, quella del lato casa e trasferta.
    const fixturesCalls = calls.filter((call) => call.table === 'fixtures');
    expect(fixturesCalls).toHaveLength(2);
    const [homeCall, awayCall] = fixturesCalls;

    const homeEq = homeCall.ops.find((op) => op.method === 'eq');
    const awayEq = awayCall.ops.find((op) => op.method === 'eq');
    // Una colonna sbagliata (es. home_team_id usato anche per il lato trasferta) restituirebbe
    // comunque dati plausibili: solo verificando gli argomenti di .eq() il bug emerge.
    expect(homeEq?.args).toEqual(['home_team_id', 10]);
    expect(awayEq?.args).toEqual(['away_team_id', 20]);

    for (const call of fixturesCalls) {
      const orderCall = call.ops.find((op) => op.method === 'order');
      const limitCall = call.ops.find((op) => op.method === 'limit');
      expect(orderCall?.args).toEqual(['date', { ascending: false }]);
      expect(limitCall?.args).toEqual([10]);
    }
  });
});
