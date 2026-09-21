// File: src/modules/homepage/today/__tests__/today.util.spec.ts
// Descrizione: Test degli helper di stato/conteggio partite (isLive/isFinished/countLiveMatches).

import type { Match } from '../services/schemas';
import { countLiveMatches, isFinished, isLive } from '../utils/today';

const mk = (status: string | null): Match => ({ id: 'x', status }) as unknown as Match;

describe('today status utils', () => {
  it('isLive riconosce solo LIVE', () => {
    expect(isLive('LIVE')).toBe(true);
    expect(isLive('FT')).toBe(false);
    expect(isLive('NS')).toBe(false);
    expect(isLive(null)).toBe(false);
  });

  it('isFinished riconosce solo FT', () => {
    expect(isFinished('FT')).toBe(true);
    expect(isFinished('LIVE')).toBe(false);
    expect(isFinished(null)).toBe(false);
  });

  it('countLiveMatches conta le partite live', () => {
    expect(countLiveMatches([mk('LIVE'), mk('FT'), mk('LIVE'), mk('NS'), mk(null)])).toBe(2);
    expect(countLiveMatches([])).toBe(0);
  });
});
