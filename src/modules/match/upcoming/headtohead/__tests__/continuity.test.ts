// File: src/modules/match/upcoming/headtohead/__tests__/continuity.test.ts
// Descrizione: Test del calcolo di continuità rosa e del peso derivato.
// Responsabilità: Verificare media delle due squadre, neutralità sui dati mancanti e formula del peso.
// Utilizzo: Regressione sulla utility continuity.

import { continuityWeight, meetingContinuity } from '../utils/continuity';

describe('meetingContinuity()', () => {
  it('media le quote delle due squadre', () => {
    expect(meetingContinuity(15, 22, 3, 20)).toBeCloseTo(0.416, 3);
  });

  it('restituisce 1 quando entrambe le rose sono intatte', () => {
    expect(meetingContinuity(22, 22, 19, 19)).toBe(1);
  });

  it('restituisce null quando mancano le formazioni di entrambe', () => {
    expect(meetingContinuity(0, 0, 0, 0)).toBeNull();
  });

  it('usa la sola squadra disponibile quando manca l altra', () => {
    expect(meetingContinuity(11, 22, 0, 0)).toBe(0.5);
  });
});

describe('continuityWeight()', () => {
  it('applica w = 0.4 + 0.6 * c', () => {
    expect(continuityWeight(1)).toBeCloseTo(1, 6);
    expect(continuityWeight(0)).toBeCloseTo(0.4, 6);
    expect(continuityWeight(0.5)).toBeCloseTo(0.7, 6);
  });

  it('è neutro a 1 quando la continuità è sconosciuta', () => {
    expect(continuityWeight(null)).toBe(1);
  });

  it('satura fuori dall intervallo 0..1', () => {
    expect(continuityWeight(1.4)).toBe(1);
    expect(continuityWeight(-0.2)).toBeCloseTo(0.4, 6);
  });
});
