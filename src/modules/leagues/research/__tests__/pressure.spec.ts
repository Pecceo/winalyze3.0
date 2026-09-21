// File: src/modules/leagues/research/__tests__/pressure.spec.ts
// Descrizione: Test del modello di "pressione" (ritardo × volume) del modulo research.

import { maxPressureScore, pressureScore, pressureTier } from '../utils/pressure';

describe('research pressure', () => {
  it('scores drought weighted by volume', () => {
    expect(pressureScore(5, 2)).toBe(10);
    expect(pressureScore(0, 3)).toBe(0);
    // volume nullo → floor a 0.1 così il ritardo conta comunque un minimo.
    expect(pressureScore(4, null)).toBeCloseTo(0.4, 5);
  });

  it('assigns a relative tier vs the hottest candidate', () => {
    const max = 10;
    expect(pressureTier(10, max)).toBe('alta');
    expect(pressureTier(8, max)).toBe('alta'); // 0.8
    expect(pressureTier(6, max)).toBe('media'); // 0.6
    expect(pressureTier(3, max)).toBe('bassa'); // 0.3
    expect(pressureTier(5, 0)).toBe('bassa'); // nessun massimo → bassa
  });

  it('computes the max pressure score across candidates', () => {
    const max = maxPressureScore([
      { delayMatches: 5, categoryAverage: 2 }, // 10
      { delayMatches: 8, categoryAverage: 1 }, // 8
      { delayMatches: 2, categoryAverage: 3 }, // 6
    ]);
    expect(max).toBe(10);
  });
});
