// File: src/modules/player/form/__tests__/utils.outcome.test.ts
// Descrizione: Test della util getMatchOutcome (esito vittoria/pareggio/sconfitta dal punto di vista della squadra).

import type { TPlayerFormMatch } from '@/modules/player/form/services/schemas';
import { getMatchOutcome } from '@/modules/player/form/utils/outcome';

const base = {
  id: 1,
  date: '2025-01-01T12:00:00.000Z',
  status: 'FT',
  home_team_id: 10,
  away_team_id: 20,
  score_home: 2,
  score_away: 1,
} as unknown as TPlayerFormMatch;

describe('getMatchOutcome', () => {
  it('returns win for the team that scored more (home)', () => {
    expect(getMatchOutcome(base, 10)).toBe('win');
  });

  it('returns loss for the opposite team (away)', () => {
    expect(getMatchOutcome(base, 20)).toBe('loss');
  });

  it('returns draw on equal score', () => {
    expect(getMatchOutcome({ ...base, score_home: 1, score_away: 1 }, 10)).toBe('draw');
  });

  it('returns null when the match is not finished', () => {
    expect(getMatchOutcome({ ...base, status: 'NS' }, 10)).toBeNull();
  });

  it('returns null when a score is missing', () => {
    expect(getMatchOutcome({ ...base, score_home: null }, 10)).toBeNull();
  });

  it('accepts a string teamId', () => {
    expect(getMatchOutcome(base, '20')).toBe('loss');
  });
});
