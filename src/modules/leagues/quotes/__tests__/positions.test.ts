// File: src/modules/leagues/quotes/__tests__/positions.test.ts
// Descrizione: Test utility classificazione e match bucket ruoli giocatore.
// Note: Verifica mapping GK/DF/MF/FW e bucket null.
import type { Player } from '../services/schemas';
import { classifyPosition, matchesBucket } from '../utils/positions';

describe('positions utils', () => {
  it('classifies common role names', () => {
    const gk: Pick<Player, 'position' | 'position_id'> = {
      position: { name: 'GK' },
      position_id: '1',
    };
    const df: Pick<Player, 'position' | 'position_id'> = {
      position: { name: 'DF' },
      position_id: '2',
    };
    const mf: Pick<Player, 'position' | 'position_id'> = {
      position: { name: 'MF' },
      position_id: '3',
    };
    const fw: Pick<Player, 'position' | 'position_id'> = {
      position: { name: 'FW' },
      position_id: '4',
    };

    expect(classifyPosition(gk)).toBe('PORTIERI');
    expect(classifyPosition(df)).toBe('DIFENSORI');
    expect(classifyPosition(mf)).toBe('CENTROCAMPISTI');
    expect(classifyPosition(fw)).toBe('ATTACCANTI');
  });
  it('matchesBucket works for ALL/null bucket', () => {
    const mf: Pick<Player, 'position' | 'position_id'> = {
      position: { name: 'MF' },
      position_id: '3',
    };
    expect(matchesBucket(mf, null)).toBe(true);
  });
});
