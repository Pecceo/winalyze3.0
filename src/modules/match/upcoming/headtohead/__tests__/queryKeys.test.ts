// File: src/modules/match/upcoming/headtohead/__tests__/queryKeys.test.ts
// Descrizione: Test delle chiavi TanStack Query del modulo.
// Responsabilità: Garantire chiavi stabili, namespaced e indipendenti dall'ordine delle squadre.
// Utilizzo: Regressione su queryKeys.

import {
  headToHeadBaselineKey,
  headToHeadContinuityKey,
  headToHeadGoalsKey,
  headToHeadMeetingsKey,
  headToHeadRivalryKey,
} from '../services/queryKeys';

describe('chiavi del modulo headtohead', () => {
  it('sono tutte sotto lo stesso namespace', () => {
    const keys = [
      headToHeadMeetingsKey({ homeTeamId: '10', awayTeamId: '20' }),
      headToHeadGoalsKey({ fixtureIds: [1, 2] }),
      headToHeadContinuityKey({ fixtureIds: [1, 2], homeTeamId: '10', awayTeamId: '20' }),
      headToHeadBaselineKey({ homeTeamId: '10', awayTeamId: '20' }),
      headToHeadRivalryKey({ homeTeamId: '10', awayTeamId: '20' }),
    ];
    for (const key of keys) {
      expect(key.slice(0, 3)).toEqual(['match', 'prematch', 'headtohead']);
    }
  });

  it("distingue le due squadre senza dipendere dall'ordine di chiamata", () => {
    expect(headToHeadMeetingsKey({ homeTeamId: '10', awayTeamId: '20' })).not.toEqual(
      headToHeadMeetingsKey({ homeTeamId: '20', awayTeamId: '10' }),
    );
  });

  it("normalizza l'ordine degli id partita", () => {
    expect(headToHeadGoalsKey({ fixtureIds: [3, 1, 2] })).toEqual(
      headToHeadGoalsKey({ fixtureIds: [1, 2, 3] }),
    );
  });

  it("normalizza l'ordine delle squadre solo per la rivalita", () => {
    expect(headToHeadRivalryKey({ homeTeamId: '10', awayTeamId: '20' })).toEqual(
      headToHeadRivalryKey({ homeTeamId: '20', awayTeamId: '10' }),
    );
  });
});
