// File: src/modules/leagues/referee/__tests__/utils.test.ts
// Descrizione: Test unitari per utilities di medie e sorting degli arbitri.
// Responsabilità: Verificare corretto calcolo medie pesate e ordinamento.

import type { Referee } from '../types';
import { calculateLeagueAverages } from '../utils/averages';
import { sortReferees } from '../utils/sorting';

const sample: Referee[] = [
  {
    id: 'r1',
    name: 'Ref A',
    matchesCount: 5,
    avgFoulsPerMatch: 10,
    avgYellowCardsPerMatch: 3,
    avgRedCardsPerMatch: 0.5,
  },
  {
    id: 'r2',
    name: 'Ref B',
    matchesCount: 15,
    avgFoulsPerMatch: 12,
    avgYellowCardsPerMatch: 4,
    avgRedCardsPerMatch: 0.2,
  },
];

describe('referee utils', () => {
  it('calcola medie pesate sulla base delle partite', () => {
    const averages = calculateLeagueAverages(sample);
    // Somma pesata: (5*10 + 15*12) / 20 = 11.5
    expect(averages.fouls).toBeCloseTo(11.5);
    // Yellow: (5*3 + 15*4) / 20 = 3.75
    expect(averages.yellowCards).toBeCloseTo(3.75);
    // Red: (5*0.5 + 15*0.2) / 20 = 0.275
    expect(averages.redCards).toBeCloseTo(0.275);
  });

  it('ordina per colonna e direzione con fallback alfabetico', () => {
    const sortedDesc = sortReferees(sample, 'matchesCount', 'desc');
    expect(sortedDesc[0]!.id).toBe('r2');

    const sortedAsc = sortReferees(sample, 'matchesCount', 'asc');
    expect(sortedAsc[0]!.id).toBe('r1');

    // Pareggio: ordina per nome
    const firstSample = sample[0]!;
    const secondSample = sample[1]!;
    const tie: Referee[] = [
      { ...firstSample, name: 'Bravo' },
      { ...secondSample, name: 'Alpha', matchesCount: firstSample.matchesCount },
    ];
    const tieSorted = sortReferees(tie, 'matchesCount', 'desc');
    expect(tieSorted[0]!.name).toBe('Alpha');
  });
});
