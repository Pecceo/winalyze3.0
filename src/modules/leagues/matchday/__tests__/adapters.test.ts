// File: src/modules/leagues/matchday/__tests__/adapters.test.ts
// Descrizione: Test unitari per funzioni di adattamento (normalizeRounds, toFixture, mapFixturesSafe).
// Responsabilità: Garantire comportamento corretto su input validi/invalidi.

import { normalizeRounds, toFixture, mapFixturesSafe, toCanonicalMatchdayReadModel } from '../services/adapters';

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

  test('preserva status null o assente invece di convertirlo in NS', () => {
    const fixtures = mapFixturesSafe([
      { id: 10, league_id: 2, round: 'G1', date: '2026-07-11T18:00:00Z', status: null },
      { id: 11, league_id: 2, round: 'G1', date: '2026-07-11T20:00:00Z' },
    ]);

    expect(fixtures).toHaveLength(2);
    expect(fixtures[0]?.status).toBeNull();
    expect(fixtures[1]?.status).toBeUndefined();
  });

  test('canonical read model separa fasi con round label uguale e conserva status null', () => {
    const model = toCanonicalMatchdayReadModel({
      rounds: [
        { season_id: 26808, stage_id: 700, round_id: 13, round_label: '13', round_order: null, order_reliable: false },
        { season_id: 26808, stage_id: 701, round_id: 13, round_label: '13', round_order: null, order_reliable: false },
      ],
      default_round: '26808:700:13',
      selected_round: '26808:700:13',
      fixtures: [{
        id: 1,
        league_id: 636,
        season_id: 26808,
        stage_id: 700,
        round_id: 13,
        round: '13',
        date: '2026-04-01T18:00:00Z',
        status: null,
      }],
    });

    expect(model.rounds).toEqual(['26808:700:13', '26808:701:13']);
    expect(model.fixtures).toHaveLength(1);
    expect(model.fixtures[0]?.stage_id).toBe('700');
    expect(model.fixtures[0]?.status).toBeNull();
    expect(model.roundMetadata['26808:700:13']?.roundOrder).toBeNull();
  });

  test('canonical read model rifiuta lo scope stagione in conflitto restituito dalla RPC', () => {
    expect(() => toCanonicalMatchdayReadModel({ input_error: 'season_scope_conflict' }))
      .toThrow('Selected matchday season conflicts with the active season scope');
  });
});
