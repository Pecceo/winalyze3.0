// File: src/modules/team/overview/tests/utils/result.test.ts
// Descrizione: Test della util esito (getResultColor / lettera di fallback).

import {
  getResultColor,
  getResultLetterFallback,
  type ResultPalette,
} from '@/modules/team/overview/utils/result';

const palette: ResultPalette = { win: 'win', draw: 'draw', loss: 'loss' };

describe('getResultColor', () => {
  it('maps each result to its palette color', () => {
    expect(getResultColor('W', palette)).toBe('win');
    expect(getResultColor('D', palette)).toBe('draw');
    expect(getResultColor('L', palette)).toBe('loss');
  });
});

describe('getResultLetterFallback', () => {
  it('returns the Italian fallback letter', () => {
    expect(getResultLetterFallback('W')).toBe('V');
    expect(getResultLetterFallback('D')).toBe('P');
    expect(getResultLetterFallback('L')).toBe('S');
  });
});
