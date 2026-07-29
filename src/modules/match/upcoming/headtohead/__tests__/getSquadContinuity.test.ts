// File: src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts
// Descrizione: Test del servizio di continuità rosa con client Supabase simulato.
// Responsabilità: Verificare il conteggio dei superstiti e l'assenza di dato quando mancano le formazioni.
// Utilizzo: Regressione sul servizio getSquadContinuity.

import { getSquadContinuity } from '../services/getSquadContinuity';

type Row = Record<string, unknown>;

/**
 * Simula le tre interrogazioni in sequenza del servizio:
 * 1) lineups delle sfide storiche, 2) fixtures della finestra di sei mesi (id soli),
 * 3) lineups della rosa attuale, filtrata per quegli id fixture.
 * Nessun embed: la rosa attuale è un fetch a due passi, non una join su fixtures!inner(date).
 */
const makeClient = (meetingLineups: Row[], recentFixtures: Row[], currentSquadLineups: Row[]) => {
  let call = 0;
  const builder = (rows: Row[]) => {
    const chain: Record<string, unknown> = {};
    const self = () => chain;
    chain.select = self;
    chain.in = self;
    chain.or = self;
    chain.gte = self;
    chain.abortSignal = () => Promise.resolve({ data: rows, error: null });
    chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
      resolve({ data: rows, error: null });
    return chain;
  };
  return {
    from: () => {
      call += 1;
      if (call === 1) return builder(meetingLineups);
      if (call === 2) return builder(recentFixtures);
      return builder(currentSquadLineups);
    },
  } as never;
};

describe('getSquadContinuity()', () => {
  it('conta i giocatori ancora presenti nelle rose recenti', async () => {
    const meetingLineups = [
      { fixture_id: 1, team_id: 10, player_id: 100 },
      { fixture_id: 1, team_id: 10, player_id: 101 },
      { fixture_id: 1, team_id: 20, player_id: 200 },
    ];
    const recentFixtures = [{ id: 111 }];
    const currentSquadLineups = [
      { team_id: 10, player_id: 100 },
      { team_id: 20, player_id: 200 },
    ];

    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client: makeClient(meetingLineups, recentFixtures, currentSquadLineups),
    });

    // casa: 1 su 2 = 0.5. trasferta: 1 su 1 = 1. media = 0.75
    expect(result.get(1)).toBeCloseTo(0.75, 6);
  });

  it('non riporta la partita quando mancano del tutto le formazioni', async () => {
    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client: makeClient([], [], []),
    });
    expect(result.has(1)).toBe(false);
  });

  it('restituisce una mappa vuota senza partite, senza interrogare il client', async () => {
    const from = jest.fn();
    const result = await getSquadContinuity({
      fixtureIds: [],
      homeTeamId: '10',
      awayTeamId: '20',
      client: { from } as never,
    });
    expect(result.size).toBe(0);
    expect(from).not.toHaveBeenCalled();
  });

  it('calcola la continuità da una sola squadra quando la formazione avversaria manca', async () => {
    const meetingLineups = [
      { fixture_id: 1, team_id: 10, player_id: 100 },
      { fixture_id: 1, team_id: 10, player_id: 101 },
    ];
    const recentFixtures = [{ id: 111 }];
    const currentSquadLineups = [{ team_id: 10, player_id: 100 }];

    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client: makeClient(meetingLineups, recentFixtures, currentSquadLineups),
    });

    // solo la casa ha una formazione: 1 su 2 = 0.5, nessuna media con la trasferta assente.
    expect(result.get(1)).toBeCloseTo(0.5, 6);
  });

  it('salta la query della rosa attuale quando la finestra di sei mesi non restituisce partite', async () => {
    const meetingLineups = [
      { fixture_id: 1, team_id: 10, player_id: 100 },
      { fixture_id: 1, team_id: 20, player_id: 200 },
    ];
    let fromCalls = 0;
    const builder = (rows: Row[]) => {
      const chain: Record<string, unknown> = {};
      const self = () => chain;
      chain.select = self;
      chain.in = self;
      chain.or = self;
      chain.gte = self;
      chain.abortSignal = () => Promise.resolve({ data: rows, error: null });
      chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
        resolve({ data: rows, error: null });
      return chain;
    };
    const client = {
      from: () => {
        fromCalls += 1;
        // 1a chiamata: lineups della sfida storica. 2a chiamata: fixtures della finestra
        // recente, che qui non restituisce id. Non deve seguirne una terza chiamata.
        return builder(fromCalls === 1 ? meetingLineups : []);
      },
    } as never;

    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client,
    });

    expect(fromCalls).toBe(2);
    // formazioni presenti ma nessun superstite rilevabile: continuità 0, non assente.
    expect(result.get(1)).toBe(0);
  });
});
