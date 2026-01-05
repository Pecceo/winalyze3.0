// File: src/modules/leagues/matchday/__tests__/adapters.test.ts
// Descrizione: Test unitari per funzioni di adattamento (normalizeRounds, toFixture, mapFixturesSafe).
// Responsabilità: Garantire comportamento corretto su input validi/invalidi.

import { normalizeRounds, toFixture, mapFixturesSafe } from '../services/adapters';

describe('matchday adapters', () => {
  test('normalizeRounds filtra e ordina', () => {
    const rounds = normalizeRounds([
      { round: 'Giornata 2' },
      { round: 'Giornata 1' },
      { round: '' },
      { round: '   ' },
      { round: null },
      { round: 'Giornata 10' },
    ]);
    expect(rounds).toEqual(['Giornata 1', 'Giornata 2', 'Giornata 10']);
  });

  test('toFixture ritorna null su riga invalida', () => {
    const f = toFixture({ id: null });
    expect(f).toBeNull();
  });

  test('mapFixturesSafe filtra righe non valide', () => {
    const list = mapFixturesSafe([
      { id: 1, league_id: 2, round: 'G1', date: new Date().toISOString(), status: 'NS' },
      { id: null },
    ]);
    expect(list.length).toBe(1);
    const first = list[0];
    expect(first).toBeDefined();
    expect(first?.id).toBe('1');
  });

  test('mapFixturesSafe espone statistiche sugli scarti', () => {
    let stats: import('../services/adapters').MapFixturesStats | undefined;

    const list = mapFixturesSafe(
      [
        { id: 1, league_id: 2, round: 'G1', date: new Date().toISOString(), status: 'NS' },
        { id: null },
        { id: 2, league_id: 3, round: 'G2', date: 'not-a-date', status: 'FT' },
      ],
      {
        onStats: (s) => {
          stats = s;
        },
      },
    );

    expect(list.length).toBe(2);
    expect(stats).toBeDefined();
    expect(stats?.validCount).toBe(2);
    expect(stats?.invalidCount).toBe(1);
    // dovremmo avere almeno un motivo raccolto
    expect(Object.keys(stats?.reasons ?? {}).length).toBeGreaterThanOrEqual(1);
  });
});
