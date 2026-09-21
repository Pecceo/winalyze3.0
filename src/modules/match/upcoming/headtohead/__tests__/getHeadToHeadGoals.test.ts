// File: src/modules/match/upcoming/headtohead/__tests__/getHeadToHeadGoals.test.ts
// Descrizione: Test del servizio di recupero degli eventi gol con client Supabase simulato.
// Responsabilità: Verificare il flag rigore e lo scarto delle righe senza minuto o squadra.
// Utilizzo: Regressione sul servizio getHeadToHeadGoals.

import { getHeadToHeadGoals } from '../services/getHeadToHeadGoals';

type Row = Record<string, unknown>;

const makeClient = (rows: Row[]) => {
  const chain: Record<string, unknown> = {};
  const self = () => chain;
  chain.select = self;
  chain.in = self;
  chain.order = self;
  chain.abortSignal = () => Promise.resolve({ data: rows, error: null });
  return { from: () => chain } as never;
};

describe('getHeadToHeadGoals()', () => {
  it('segna solo il tipo 16 come rigore e scarta minuto o squadra assenti', async () => {
    const rows: Row[] = [
      { fixture_id: 1, type: 14, minute: 10, participant_id: 100 },
      { fixture_id: 1, type: 15, minute: 20, participant_id: 100 },
      { fixture_id: 1, type: 16, minute: 30, participant_id: 200 },
      { fixture_id: 1, type: 14, minute: null, participant_id: 100 },
      { fixture_id: 1, type: 14, minute: 40, participant_id: null },
    ];

    const result = await getHeadToHeadGoals({ fixtureIds: [1], client: makeClient(rows) });

    const goals = result.get(1);
    expect(goals).toHaveLength(3);
    expect(goals).toEqual([
      { minute: 10, teamId: 100, penalty: false },
      { minute: 20, teamId: 100, penalty: false },
      { minute: 30, teamId: 200, penalty: true },
    ]);
  });

  it('restituisce una mappa vuota senza id partita, senza interrogare il client', async () => {
    const from = jest.fn();
    const result = await getHeadToHeadGoals({ fixtureIds: [], client: { from } as never });
    expect(result.size).toBe(0);
    expect(from).not.toHaveBeenCalled();
  });
});
