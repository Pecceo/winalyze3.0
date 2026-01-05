// File: src/modules/match/upcoming/combined-formations/__tests__/stats.test.ts
// Descrizione: Test per utilità statistiche (resolveKey e getPlayerStatValue).
// Responsabilità: Garantire mapping corretto tra giocatore/side e metrica.
// Utilizzo: Suite Jest del modulo combined-formations.

import type { AggregatedPlayerStats, PlayerView } from '../../combined-formations/types';
import { getPlayerStatValue } from '../../combined-formations/utils/stats';

describe('stats utils', () => {
  const pHome: PlayerView = { id: 1, name: 'H', row: 2, col: 1, team_id: 'H' };
  const pAway: PlayerView = { id: 2, name: 'A', row: 2, col: 1, team_id: 'A' };
  const match = { home_team_id: 'H', away_team_id: 'A' };

  test('returns home avg for FALLI_FATTI when player is home', () => {
    const stats: AggregatedPlayerStats = { 1: { home_fouls_avg: 1.2 } };
    expect(getPlayerStatValue(stats, pHome, match, 'FALLI_FATTI', false)).toBe(1.2);
  });

  test('returns away per90 for CONTRASTI when x90 and player is away', () => {
    const stats: AggregatedPlayerStats = { 2: { away_tackles_per90: 3.4 } };
    expect(getPlayerStatValue(stats, pAway, match, 'CONTRASTI', true)).toBe(3.4);
  });
});
