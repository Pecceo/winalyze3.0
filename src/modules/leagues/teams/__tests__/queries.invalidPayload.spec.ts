// File: src/modules/leagues/teams/__tests__/queries.invalidPayload.spec.ts
// Descrizione: Verifica che il servizio fallisca su payload non valido (schema Zod).

import { fetchTeamsByLeague } from '../services/queries';

// Mock del client Supabase per restituire payload non conforme
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => {
    const response = Promise.resolve({
      data: [{ team: { id: '', name: '   ', logo: 42 } }],
      error: null,
    });
    const query = {
      select() {
        return this;
      },
      eq() {
        return this;
      },
      order() {
        return this;
      },
      range() {
        return this;
      },
      then: response.then.bind(response),
    };
    return { from: () => query };
  },
}));

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));

describe('queries: invalid payload handling', () => {
  it('throws on invalid payload', async () => {
    await expect(fetchTeamsByLeague('10', { seasonId: 2026 })).rejects.toThrow(
      'Invalid teams data',
    );
  });
});
