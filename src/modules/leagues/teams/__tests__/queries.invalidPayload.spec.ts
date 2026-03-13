// File: src/modules/leagues/teams/__tests__/queries.invalidPayload.spec.ts
// Descrizione: Verifica che il servizio fallisca su payload non valido (schema Zod).

import { fetchTeamsByLeague } from '../services/queries';

// Mock del client Supabase per restituire payload non conforme
jest.mock('@/core/supabase', () => ({
  getSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () =>
          Promise.resolve({
            // payload non valido: id vuoto, name solo spazi (diventa stringa vuota dopo trim)
            data: [{ team: { id: '', name: '   ', logo: 42 } }],
            error: null,
          }),
      }),
    }),
  }),
}));

jest.mock('@/core/logger/logger', () => ({
  logger: { error: jest.fn(), warn: jest.fn(), info: jest.fn(), debug: jest.fn() },
}));

describe('queries: invalid payload handling', () => {
  it('throws on invalid payload', async () => {
    await expect(fetchTeamsByLeague('10')).rejects.toBeTruthy();
  });
});
