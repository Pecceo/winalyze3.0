// File: src/modules/match/upcoming/headtohead/__tests__/getSquadContinuity.test.ts
// Descrizione: Test del servizio di continuità rosa con client Supabase simulato.
// Responsabilità: Verificare il conteggio dei superstiti, l'assenza di dato quando mancano le
//   formazioni e il contenuto dei filtri del fetch a due passi sulla rosa attuale.
// Utilizzo: Regressione sul servizio getSquadContinuity.

import { getSquadContinuity } from '../services/getSquadContinuity';

type Row = Record<string, unknown>;
type RecordedCall = { method: string; args: unknown[] };
type FromCall = { table: string; ops: RecordedCall[] };

/**
 * Simula le tre interrogazioni in sequenza del servizio:
 * 1) lineups delle sfide storiche, 2) fixtures della finestra di sei mesi (id soli),
 * 3) lineups della rosa attuale, filtrata per quegli id fixture.
 * Nessun embed: la rosa attuale è un fetch a due passi, non una join su fixtures!inner(date).
 * Registra tabella e argomenti di ogni chiamata incatenata (non solo l'ordine/il conteggio),
 * così i test possono verificare il contenuto dei filtri.
 */
const makeClient = (meetingLineups: Row[], recentFixtures: Row[], currentSquadLineups: Row[]) => {
  const calls: FromCall[] = [];
  const builder = (table: string, rows: Row[]) => {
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
    chain.in = record('in');
    chain.or = record('or');
    chain.gte = record('gte');
    chain.abortSignal = (...args: unknown[]) => {
      ops.push({ method: 'abortSignal', args });
      return Promise.resolve({ data: rows, error: null });
    };
    chain.then = (resolve: (value: { data: Row[]; error: null }) => unknown) =>
      resolve({ data: rows, error: null });
    return chain;
  };
  let call = 0;
  const client = {
    from: (table: string) => {
      call += 1;
      if (call === 1) return builder(table, meetingLineups);
      if (call === 2) return builder(table, recentFixtures);
      return builder(table, currentSquadLineups);
    },
  };
  return { client: client as never, calls };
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

    const { client } = makeClient(meetingLineups, recentFixtures, currentSquadLineups);
    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client,
    });

    // casa: 1 su 2 = 0.5. trasferta: 1 su 1 = 1. media = 0.75
    expect(result.get(1)).toBeCloseTo(0.75, 6);
  });

  it('non riporta la partita quando mancano del tutto le formazioni', async () => {
    const { client } = makeClient([], [], []);
    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client,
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

    const { client } = makeClient(meetingLineups, recentFixtures, currentSquadLineups);
    const result = await getSquadContinuity({
      fixtureIds: [1],
      homeTeamId: '10',
      awayTeamId: '20',
      client,
    });

    // solo la casa ha una formazione: 1 su 2 = 0.5, nessuna media con la trasferta assente.
    expect(result.get(1)).toBeCloseTo(0.5, 6);
  });

  it('esprime nel primo passo il filtro OR tra le due squadre e la soglia dei sei mesi', async () => {
    const meetingLineups = [
      { fixture_id: 1, team_id: 10, player_id: 100 },
      { fixture_id: 1, team_id: 20, player_id: 200 },
    ];
    const recentFixtures = [{ id: 111 }];
    const currentSquadLineups = [
      { team_id: 10, player_id: 100 },
      { team_id: 20, player_id: 200 },
    ];
    const { client, calls } = makeClient(meetingLineups, recentFixtures, currentSquadLineups);

    const sixMonthsAgo = () => {
      const date = new Date();
      date.setMonth(date.getMonth() - 6);
      return date.getTime();
    };
    const before = sixMonthsAgo();
    await getSquadContinuity({ fixtureIds: [1], homeTeamId: '10', awayTeamId: '20', client });
    const after = sixMonthsAgo();

    // 2a chiamata from(): fixtures della finestra recente (primo passo del fetch a due passi).
    const step1 = calls[1];
    expect(step1.table).toBe('fixtures');
    const orCall = step1.ops.find((op) => op.method === 'or');
    const gteCall = step1.ops.find((op) => op.method === 'gte');
    // (home_team_id in (10,20) OR away_team_id in (10,20)) AND date >= sei mesi fa: un .or()
    // spostato o riscritto allargherebbe silenziosamente il filtro a ogni fixture della finestra.
    expect(orCall?.args[0]).toBe('home_team_id.in.(10,20),away_team_id.in.(10,20)');
    expect(gteCall?.args[0]).toBe('date');
    const gteTimestamp = new Date(gteCall?.args[1] as string).getTime();
    expect(gteTimestamp).toBeGreaterThanOrEqual(before);
    expect(gteTimestamp).toBeLessThanOrEqual(after);
  });

  it('nel secondo passo filtra i lineups per team_id e per gli id fixture del primo passo', async () => {
    const meetingLineups = [
      { fixture_id: 1, team_id: 10, player_id: 100 },
      { fixture_id: 1, team_id: 20, player_id: 200 },
    ];
    const recentFixtures = [{ id: 111 }, { id: 222 }];
    const currentSquadLineups = [
      { team_id: 10, player_id: 100 },
      { team_id: 20, player_id: 200 },
    ];
    const { client, calls } = makeClient(meetingLineups, recentFixtures, currentSquadLineups);

    await getSquadContinuity({ fixtureIds: [1], homeTeamId: '10', awayTeamId: '20', client });

    // 3a chiamata from(): lineups della rosa attuale (secondo passo del fetch a due passi).
    const step2 = calls[2];
    expect(step2.table).toBe('lineups');
    const inCalls = step2.ops.filter((op) => op.method === 'in');
    expect(inCalls).toEqual([
      { method: 'in', args: ['team_id', [10, 20]] },
      { method: 'in', args: ['fixture_id', [111, 222]] },
    ]);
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
