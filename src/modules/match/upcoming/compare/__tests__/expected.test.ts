// File: src/modules/match/upcoming/compare/__tests__/expected.test.ts
// Descrizione: Test della funzione expected().
// Responsabilità: Validare il calcolo della media tra valori home e away.
// Utilizzo: Base di regressione per la utility expected.

// Import componenti/moduli interni
import { expected } from '../utils/expected';

describe('expected()', () => {
  it('calcola la media tra for e against', () => {
    expect(expected(10, 6)).toBe(8);
    expect(expected(0, 0)).toBe(0);
  });
});
