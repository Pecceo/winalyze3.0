// File: src/modules/match/upcoming/combined-formations/__tests__/predictions.test.ts
// Descrizione: Test di generazione testi previsionali.
// Responsabilità: Verificare produzione di output quando i threshold sono superati.
// Utilizzo: Suite Jest del modulo combined-formations.

import type { AggregatedPlayerStats, PlayerView } from '../../combined-formations/types';
import { generatePredictions } from '../../combined-formations/utils/predictions';

const mkP = (id: number, name: string, row: number, col: number, team: string): PlayerView => ({
  id,
  name,
  row,
  col,
  team_id: team,
});

describe('predictions utils', () => {
  test('produces texts for high fouls made with nearby opponents', () => {
    const pHomeAnchor = mkP(3, 'H-anchor', 2, 1, 'H');
    const pHome = mkP(1, 'A', 3, 1, 'H');
    const pAway = mkP(2, 'B', 4, 1, 'A');
    const pAwayAnchor = mkP(4, 'A-anchor', 2, 1, 'A');
    const home = [pHomeAnchor, pHome];
    const away = [pAway, pAwayAnchor];
    const all = [...home, ...away];
    const statsMap: AggregatedPlayerStats = {
      1: { home_fouls_avg: 2.0 },
      2: { away_fouls_drawn_avg: 2.0 },
    };
    const out = generatePredictions(
      all,
      home,
      away,
      { home_team_id: 'H', away_team_id: 'A' },
      statsMap,
      'FALLI_FATTI',
      false,
    );
    expect(out.length).toBeGreaterThan(0);
  });
});
