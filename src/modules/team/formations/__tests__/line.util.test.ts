// File: src/modules/team/formations/__tests__/line.util.test.ts
// Descrizione: Test della util reparto (getLineKey / getLineColor / lineKeyToI18n).

import {
  getLineColor,
  getLineKey,
  LINE_KEYS,
  lineKeyToI18n,
  type LinePalette,
} from '../utils/line';

describe('getLineKey', () => {
  it('mappa un 4-righe a GK/DEF/MID/ATT', () => {
    const rows = [1, 2, 3, 4];
    expect(getLineKey(1, rows)).toBe('GK');
    expect(getLineKey(2, rows)).toBe('DEF');
    expect(getLineKey(3, rows)).toBe('MID');
    expect(getLineKey(4, rows)).toBe('ATT');
  });

  it('tratta le righe intermedie come MID', () => {
    const rows = [1, 2, 3, 4, 5];
    expect(getLineKey(3, rows)).toBe('MID');
    expect(getLineKey(4, rows)).toBe('MID');
    expect(getLineKey(5, rows)).toBe('ATT');
  });

  it('gestisce riga singola e lista vuota', () => {
    expect(getLineKey(1, [1])).toBe('GK');
    expect(getLineKey(2, [])).toBe('MID');
  });
});

describe('getLineColor', () => {
  const palette: LinePalette = { GK: 'g', DEF: 'd', MID: 'm', ATT: 'a' };
  it('ritorna il colore del reparto', () => {
    expect(getLineColor('DEF', palette)).toBe('d');
    expect(getLineColor('ATT', palette)).toBe('a');
  });
  it('espone le chiavi in ordine', () => {
    expect(LINE_KEYS).toEqual(['GK', 'DEF', 'MID', 'ATT']);
  });
});

describe('lineKeyToI18n', () => {
  it('mappa ai suffissi i18n', () => {
    expect(lineKeyToI18n('GK')).toBe('gk');
    expect(lineKeyToI18n('DEF')).toBe('def');
    expect(lineKeyToI18n('MID')).toBe('mid');
    expect(lineKeyToI18n('ATT')).toBe('att');
  });
});
