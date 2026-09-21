// File: src/modules/match/upcoming/headtohead/__tests__/getTeamRivalry.test.ts
// Descrizione: Test del lookup bidirezionale delle rivalita.
// Responsabilita: Distinguere relazione presente, assente, input invalido ed errore DB.

jest.mock('@/core/logger/logger', () => ({ logger: { warn: jest.fn() } }));

import { getTeamRivalry } from '../services/getTeamRivalry';

type Response = {
  data: { last_updated: string }[] | null;
  error: { message: string } | null;
};

const makeClient = (response: Response) => {
  const chain: Record<string, jest.Mock> = {};
  for (const method of ['select', 'or', 'order', 'limit']) {
    chain[method] = jest.fn(() => chain);
  }
  chain.abortSignal = jest.fn(async () => response);

  return {
    client: { from: jest.fn(() => chain) } as never,
    chain,
  };
};

describe('getTeamRivalry()', () => {
  it('riconosce la relazione e interroga entrambe le direzioni', async () => {
    const { client, chain } = makeClient({
      data: [{ last_updated: '2026-08-10T15:58:15Z' }],
      error: null,
    });

    await expect(getTeamRivalry({ homeTeamId: '10', awayTeamId: '20', client })).resolves.toEqual({
      status: 'listed',
      lastUpdated: '2026-08-10T15:58:15Z',
    });

    expect(chain.or).toHaveBeenCalledWith(
      'and(team_id.eq.10,rival_team_id.eq.20),and(team_id.eq.20,rival_team_id.eq.10)',
    );
    expect(chain.order).toHaveBeenCalledWith('last_updated', { ascending: false });
    expect(chain.limit).toHaveBeenCalledWith(1);
  });

  it('restituisce not_listed quando la coppia non compare', async () => {
    const { client } = makeClient({ data: [], error: null });

    await expect(getTeamRivalry({ homeTeamId: '10', awayTeamId: '20', client })).resolves.toEqual({
      status: 'not_listed',
    });
  });

  it('rifiuta input invalidi senza interrogare il database', async () => {
    const { client } = makeClient({ data: [], error: null });

    await expect(
      getTeamRivalry({ homeTeamId: 'non-numerico', awayTeamId: '20', client }),
    ).resolves.toEqual({ status: 'not_listed' });
    expect((client as { from: jest.Mock }).from).not.toHaveBeenCalled();
  });

  it('propaga gli errori invece di convertirli in assenza di rivalita', async () => {
    const { client } = makeClient({ data: null, error: { message: 'permission denied' } });

    await expect(getTeamRivalry({ homeTeamId: '10', awayTeamId: '20', client })).rejects.toThrow(
      'permission denied',
    );
  });
});
