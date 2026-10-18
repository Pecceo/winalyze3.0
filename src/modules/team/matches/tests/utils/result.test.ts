// File: src/modules/team/matches/tests/utils/result.test.ts
// Descrizione: Test della util esito (getMatchResult / colore / lettera di fallback).

import type { TeamMatch } from '@/modules/team/matches/types';
import {
  getMatchResult,
  getResultColor,
  getResultLetterFallback,
  type ResultPalette,
} from '@/modules/team/matches/utils/result';

const base = {
  id: 1,
  date: '2024-01-10T15:00:00.000Z',
  status: 'FT',
  home_team_id: 10,
  away_team_id: 20,
  score_home: 2,
  score_away: 1,
} as unknown as TeamMatch;

const palette: ResultPalette = { win: 'win', draw: 'draw', loss: 'loss' };

describe('getMatchResult', () => {
  it('returns W for the home team that scored more', () => {
    expect(getMatchResult(base, 10)).toBe('W');
  });
  it('returns L for the away team', () => {
    expect(getMatchResult(base, 20)).toBe('L');
  });
  it('returns D on equal score', () => {
    expect(getMatchResult({ ...base, score_home: 1, score_away: 1 }, 10)).toBe('D');
  });
  it('returns null when the match is not finished', () => {
    expect(getMatchResult({ ...base, status: 'NS' }, 10)).toBeNull();
  });
  it('returns null when a score is missing', () => {
    expect(getMatchResult({ ...base, score_home: null }, 10)).toBeNull();
  });
  it('accepts a string teamId', () => {
    expect(getMatchResult(base, '20')).toBe('L');
  });
});

describe('getResultColor', () => {
  it('maps each result to its palette color', () => {
    expect(getResultColor('W', palette)).toBe('win');
    expect(getResultColor('D', palette)).toBe('draw');
    expect(getResultColor('L', palette)).toBe('loss');
  });
});

describe('getResultLetterFallback', () => {
  it('returns the V/P/S fallback letters', () => {
    expect(getResultLetterFallback('W')).toBe('V');
    expect(getResultLetterFallback('D')).toBe('P');
    expect(getResultLetterFallback('L')).toBe('S');
  });
});
