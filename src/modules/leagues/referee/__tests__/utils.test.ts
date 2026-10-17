// File: src/modules/leagues/referee/__tests__/utils.test.ts
// Descrizione: Test unitari per medie di lega e ordinamento del ranking arbitri per metrica.

import type { Referee } from '../types';
import { calculateLeagueAverages } from '../utils/averages';
import { sortRefereesByMetric } from '../utils/sorting';

function ref(partial: Partial<Referee> & Pick<Referee, 'id' | 'name'>): Referee {
  return {
    matchesCount: 0,
    avgFoulsPerMatch: 0,
    avgYellowCardsPerMatch: 0,
    avgRedCardsPerMatch: 0,
    foulsHome: 0,
    foulsAway: 0,
    yellowHome: 0,
    yellowAway: 0,
    redHome: 0,
    redAway: 0,
    ...partial,
  };
}

const sample: Referee[] = [
  ref({
    id: 'r1',
    name: 'Ref A',
    matchesCount: 5,
    avgFoulsPerMatch: 10,
    avgYellowCardsPerMatch: 3,
    avgRedCardsPerMatch: 0.5,
  }),
  ref({
    id: 'r2',
    name: 'Ref B',
    matchesCount: 15,
    avgFoulsPerMatch: 12,
    avgYellowCardsPerMatch: 4,
    avgRedCardsPerMatch: 0.2,
  }),
];

describe('referee utils', () => {
  it('calcola medie pesate sulla base delle partite', () => {
    const averages = calculateLeagueAverages(sample);
    // (5*10 + 15*12) / 20 = 11.5
    expect(averages.fouls).toBeCloseTo(11.5);
    // (5*3 + 15*4) / 20 = 3.75
    expect(averages.yellowCards).toBeCloseTo(3.75);
    // (5*0.5 + 15*0.2) / 20 = 0.275
    expect(averages.redCards).toBeCloseTo(0.275);
  });

  it('ordina per metrica e direzione con fallback alfabetico', () => {
    const desc = sortRefereesByMetric(sample, 'fouls', 'desc');
    expect(desc[0]!.id).toBe('r2'); // 12 > 10

    const asc = sortRefereesByMetric(sample, 'fouls', 'asc');
    expect(asc[0]!.id).toBe('r1');

    // Pareggio sul valore → ordina per nome.
    const tie: Referee[] = [
      ref({ id: 'x', name: 'Bravo', avgFoulsPerMatch: 9 }),
      ref({ id: 'y', name: 'Alpha', avgFoulsPerMatch: 9 }),
    ];
    const tieSorted = sortRefereesByMetric(tie, 'fouls', 'desc');
    expect(tieSorted[0]!.name).toBe('Alpha');
  });

  it('ordina per metrica risultati usando resultsByReferee', () => {
    const results = {
      r1: { homeWinPct: 30, drawPct: 40, awayWinPct: 30 },
      r2: { homeWinPct: 50, drawPct: 20, awayWinPct: 30 },
    };
    const byDraw = sortRefereesByMetric(sample, 'draw', 'desc', results);
    expect(byDraw[0]!.id).toBe('r1'); // 40% > 20%
  });
});
