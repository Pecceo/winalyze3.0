// File: src/modules/match/upcoming/headtohead/__tests__/getHeadToHeadMeetings.test.ts
// Descrizione: Test del servizio di recupero delle sfide dirette con client Supabase simulato.
// Responsabilità: Verificare il filtro sulle due combinazioni casa/trasferta e il caso di statistiche assenti.
// Utilizzo: Regressione sul servizio getHeadToHeadMeetings.

import { getHeadToHeadMeetings } from '../services/getHeadToHeadMeetings';

type Row = Record<string, unknown>;

const makeClient = (tables: Record<string, Row[]>, onOr?: (filter: string) => void) =>
  ({
    from: (table: string) => {
      const chain: Record<string, unknown> = {};
      const self = () => chain;
      chain.select = self;
      chain.or = (filter: string) => {
        onOr?.(filter);
        return chain;
      };
      chain.in = self;
      chain.not = self;
      chain.order = self;
      chain.abortSignal = () => Promise.resolve({ data: tables[table] ?? [], error: null });
      chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
        resolve({ data: tables[table] ?? [], error: null });
      return chain;
    },
  }) as never;

describe('getHeadToHeadMeetings()', () => {
  it('mappa una sfida senza riga in match_statistics su stats: null', async () => {
    const client = makeClient({
      fixtures: [
        {
          id: 1,
          date: '2024-01-01T00:00:00Z',
          league_id: 5,
          season_id: null,
          home_team_id: 10,
          away_team_id: 20,
          score_home: 2,
          score_away: 1,
          ht_home: 1,
          ht_away: 0,
        },
      ],
      match_statistics: [],
      leagues: [{ id: 5, name: 'Serie A' }],
    });

    const result = await getHeadToHeadMeetings({
      homeTeamId: '10',
      awayTeamId: '20',
      client,
    });

    expect(result).toHaveLength(1);
    expect(result[0].stats).toBeNull();
    expect(result[0].leagueName).toBe('Serie A');
  });

  it('interroga entrambe le combinazioni casa/trasferta delle due squadre', async () => {
    const filters: string[] = [];
    const client = makeClient({ fixtures: [], match_statistics: [], leagues: [] }, (filter) =>
      filters.push(filter),
    );

    await getHeadToHeadMeetings({ homeTeamId: '10', awayTeamId: '20', client });

    expect(filters[0]).toContain('and(home_team_id.eq.10,away_team_id.eq.20)');
    expect(filters[0]).toContain('and(home_team_id.eq.20,away_team_id.eq.10)');
  });
});
