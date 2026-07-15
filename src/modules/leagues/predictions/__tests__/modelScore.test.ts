// File: src/modules/leagues/predictions/__tests__/modelScore.test.ts
// Description: Test dell'aggregatore del track-record del modello.

import { aggregateModelScore } from '../services/modelScore';

describe('aggregateModelScore', () => {
  it('conta gli esiti e calcola l’hit-rate sui decisi (esclude i void)', () => {
    const score = aggregateModelScore([
      { settledOutcome: 'win' },
      { settledOutcome: 'win' },
      { settledOutcome: 'win' },
      { settledOutcome: 'loss' },
      { settledOutcome: 'void' },
      {},
    ]);
    expect(score.win).toBe(3);
    expect(score.loss).toBe(1);
    expect(score.void).toBe(1);
    expect(score.decided).toBe(4);
    expect(score.settled).toBe(5);
    expect(score.hitRate).toBeCloseTo(0.75, 5);
  });

  it('ritorna hit-rate null senza esiti decisi', () => {
    const score = aggregateModelScore([{ settledOutcome: 'void' }, {}]);
    expect(score.decided).toBe(0);
    expect(score.settled).toBe(1);
    expect(score.hitRate).toBeNull();
  });

  it('gestisce input vuoto', () => {
    expect(aggregateModelScore([])).toEqual({
      win: 0,
      loss: 0,
      void: 0,
      decided: 0,
      settled: 0,
      hitRate: null,
    });
  });
});
