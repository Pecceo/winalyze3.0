// File: src/modules/leagues/performance/__tests__/format.test.ts
// Scopo: Verifica util di formattazione (percentuali e numeri) per stabilità UI.

import { formatNumber, formatPercent } from '../utils/format';

describe('utils/format', () => {
  it('formatPercent aggiunge % e usa locale it-IT', () => {
    expect(formatPercent(55)).toBe('55%');
    expect(formatPercent(55.4)).toBe('55,4%');
  });

  it('formatNumber usa max 1 decimale (locale-aware)', () => {
    // Evita dipendenze dall ICU nel runtime dei test per il separatore migliaia
    expect(formatNumber(12.34)).toBe('12,3');
  });

  it('usa un trattino lungo per i valori mancanti', () => {
    expect(formatNumber(null)).toBe('—');
    expect(formatPercent(undefined)).toBe('—');
  });
});
