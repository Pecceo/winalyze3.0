// File: src/modules/match/upcoming/headtohead/__tests__/thresholds.test.ts
// Descrizione: Test delle soglie del motore delle costanti.
// Responsabilità: Bloccare modifiche accidentali ai valori approvati nella spec.
// Utilizzo: Regressione sulle costanti condivise dal modulo.

import { THRESHOLDS } from '../constants/thresholds';

describe('THRESHOLDS', () => {
  it('espone i valori approvati nella spec', () => {
    expect(THRESHOLDS.minMeetings).toBe(4);
    expect(THRESHOLDS.dominanceHigh).toBe(0.75);
    expect(THRESHOLDS.dominanceLow).toBe(0.25);
    expect(THRESHOLDS.minDelta).toBe(0.2);
    expect(THRESHOLDS.displayCap).toBe(4);
    expect(THRESHOLDS.clearSignalMinMeetings).toBe(5);
    expect(THRESHOLDS.clearSignalMinDelta).toBe(0.3);
    expect(THRESHOLDS.continuityFloor).toBe(0.4);
  });
});
