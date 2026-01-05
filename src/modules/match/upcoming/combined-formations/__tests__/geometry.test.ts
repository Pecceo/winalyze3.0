// File: src/modules/match/upcoming/combined-formations/__tests__/geometry.test.ts
// Descrizione: Test per utilità geometriche di posizionamento giocatori.
// Responsabilità: Validare coordinate cartesiane e ricerca vicini.
// Utilizzo: Suite Jest del modulo combined-formations.

import type { PlayerView } from '../../combined-formations/types';
import {
  findNearbyPlayersCartesian,
  getCartesianCoordinates,
} from '../../combined-formations/utils/geometry';

const mkP = (id: number, row: number, col: number, team: string): PlayerView => ({
  id,
  name: `P${id}`,
  row,
  col,
  team_id: team,
});

describe('geometry utils', () => {
  test('getCartesianCoordinates returns valid X for both teams (no mirror)', () => {
    const home = [mkP(1, 2, 1, 'H')];
    const away = [mkP(2, 2, 1, 'A')];
    const h = getCartesianCoordinates(home[0], home, away, {
      home_team_id: 'H',
      away_team_id: 'A',
    });
    const a = getCartesianCoordinates(away[0], home, away, {
      home_team_id: 'H',
      away_team_id: 'A',
    });
    expect(h.x).toBeGreaterThanOrEqual(0);
    expect(h.x).toBeLessThanOrEqual(1);
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(a.x).toBeLessThanOrEqual(1);
  });

  test('findNearbyPlayersCartesian excludes goalkeeper row (row=1) and includes opposite team', () => {
    const sel = mkP(10, 3, 3, 'H');
    const home = [sel, mkP(11, 2, 3, 'H'), mkP(12, 1, 1, 'H')]; // 12 is GK row
    const away = [mkP(21, 3, 4, 'A')];
    const all = [...home, ...away];
    const near = findNearbyPlayersCartesian(
      sel,
      all,
      home,
      away,
      { home_team_id: 'H', away_team_id: 'A' },
      27,
    );
    expect(near.find((p) => p.id === 12)).toBeUndefined(); // gk excluded
    expect(near.find((p) => p.id === 21)).toBeDefined(); // opposite team included (legacy behavior)
  });
});
