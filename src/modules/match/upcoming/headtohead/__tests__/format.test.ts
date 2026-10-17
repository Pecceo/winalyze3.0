// File: src/modules/match/upcoming/headtohead/__tests__/format.test.ts
// Descrizione: Test dei formattatori condivisi dalle card del testa a testa.
// Responsabilità: Pinnare valore, scarto e date. Lo scarto e' il numero che la tab esiste per mostrare.

import { formatAverage, formatDelta, formatMeetingDate, formatMonthYear } from '../utils/format';

const count = (decimals: number) => ({ unit: 'count' as const, decimals });
const percent = { unit: 'percent' as const, decimals: 0 };

describe('formatAverage', () => {
  it('rende una metrica percent come percentuale intera', () => {
    expect(formatAverage(0.75, percent)).toBe('75%');
  });

  it('rende una metrica count con i suoi decimali', () => {
    expect(formatAverage(3, count(2))).toBe('3.00');
    expect(formatAverage(9.14, count(1))).toBe('9.1');
  });
});

describe('formatDelta', () => {
  // Il punto di tutto il ridisegno: una metrica percent deve leggere "+22", mai "+0.22".
  it('rende lo scarto di una metrica percent in punti percentuali interi', () => {
    expect(formatDelta(0.22, percent)).toBe('+22');
    expect(formatDelta(-0.19, percent)).toBe('-19');
  });

  it('rende lo scarto di una metrica count con i suoi decimali', () => {
    expect(formatDelta(0.8, count(2))).toBe('+0.80');
    expect(formatDelta(-1.3, count(1))).toBe('-1.3');
  });

  it('non mette segno su uno scarto nullo', () => {
    expect(formatDelta(0, count(2))).toBe('0.00');
  });

  // Arrotondare prima di guardare il segno, altrimenti -0.001 con due decimali
  // esce "-0.00": un meno davanti a zero, cioe' un valore inventato.
  it('non produce meno zero quando lo scarto si annulla nell arrotondamento', () => {
    expect(formatDelta(-0.001, count(2))).toBe('0.00');
    expect(formatDelta(-0.0004, percent)).toBe('0');
  });

  it('non produce piu zero nel caso simmetrico', () => {
    expect(formatDelta(0.001, count(2))).toBe('0.00');
  });
});

describe('formatMeetingDate e formatMonthYear', () => {
  const iso = '2025-03-22T12:00:00Z';

  it('rende la data di una sfida in forma breve italiana', () => {
    expect(formatMeetingDate(iso)).toBe('22 mar 2025');
  });

  it('rende mese e anno per le date sotto le pillole', () => {
    expect(formatMonthYear(iso)).toBe('mar 2025');
  });

  it('restituisce stringa vuota su una data non valida', () => {
    expect(formatMeetingDate('non-una-data')).toBe('');
    expect(formatMonthYear('non-una-data')).toBe('');
  });
});
