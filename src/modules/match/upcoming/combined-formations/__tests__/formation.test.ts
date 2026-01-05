// File: src/modules/match/upcoming/combined-formations/__tests__/formation.test.ts
// Descrizione: Test unitari per util di formazione (parseRowCol, computeFormationString).
// Responsabilità: Garantire parsing e aggregazione righe corretti.
// Utilizzo: Suite Jest del modulo combined-formations.

import type { PlayerView } from '../../combined-formations/types';
import { computeFormationString, parseRowCol } from '../../combined-formations/utils/formation';

describe('formation utils', () => {
  test('parseRowCol parses "3-5-2#2-3" as row=2,col=3', () => {
    const coords = parseRowCol('3-5-2#2-3');
    expect(coords).toEqual({ row: 2, col: 3 });
  });

  test('parseRowCol returns null for invalid or missing formation_field', () => {
    expect(parseRowCol(null)).toBeNull();
    expect(parseRowCol('invalid')).toBeNull();
    expect(parseRowCol('0:0')).toBeNull();
  });

  test('computeFormationString ignores GK row (row=1) and aggregates others', () => {
    const players: PlayerView[] = [
      { id: 1, name: 'GK', row: 1, col: 1, team_id: 'A' },
      { id: 2, name: 'D1', row: 2, col: 1, team_id: 'A' },
      { id: 3, name: 'D2', row: 2, col: 2, team_id: 'A' },
      { id: 4, name: 'M1', row: 3, col: 1, team_id: 'A' },
    ];
    expect(computeFormationString(players)).toBe('2-1');
  });
});
