// File: src/modules/match/upcoming/headtohead/__tests__/statColumns.test.ts
// Descrizione: Test del mapper delle statistiche di match_statistics verso il dominio.
// Responsabilità: Verificare che ogni colonna casa/trasferta sia mappata sul campo corretto,
//   senza scambi, e il caso di riga assente.
// Utilizzo: Regressione sulla utility statColumns, condivisa da getHeadToHeadMeetings e
//   getBaselineMatches.

import { STAT_COLUMNS, toStats, type StatRow } from '../services/statColumns';

describe('toStats()', () => {
  it('richiede esplicitamente tutte le colonne delle metriche statistiche supportate', () => {
    for (const column of [
      'shots_home',
      'shots_away',
      'shots_on_target_home',
      'shots_on_target_away',
      'fouls_home',
      'fouls_away',
      'corners_home',
      'corners_away',
      'offsides_home',
      'offsides_away',
      'saves_home',
      'saves_away',
      'tackles_home',
      'tackles_away',
      'yellow_cards_home',
      'yellow_cards_away',
      'red_cards_home',
      'red_cards_away',
    ]) {
      expect(STAT_COLUMNS.split(',')).toContain(column);
    }
  });

  it('mappa ogni colonna casa/trasferta sul campo corrispondente', () => {
    // Valori tutti distinti (anche tra loro) così uno scambio casa/trasferta o tra colonne
    // diverse farebbe fallire l'assert invece di restituire dati comunque plausibili.
    const row: StatRow = {
      fixture_id: 1,
      possession_home: 61,
      possession_away: 39,
      corners_home: 7,
      corners_away: 3,
      shots_home: 18,
      shots_away: 11,
      shots_on_target_home: 9,
      shots_on_target_away: 4,
      fouls_home: 12,
      fouls_away: 15,
      offsides_home: 6,
      offsides_away: 2,
      saves_home: 4,
      saves_away: 7,
      tackles_home: 19,
      tackles_away: 24,
      yellow_cards_home: 2,
      yellow_cards_away: 5,
      red_cards_home: 0,
      red_cards_away: 1,
      big_chances_home: 6,
      big_chances_away: 8,
      dangerous_attacks_home: 47,
      dangerous_attacks_away: 33,
    };

    expect(toStats(row)).toEqual({
      possessionHome: 61,
      possessionAway: 39,
      cornersHome: 7,
      cornersAway: 3,
      shotsHome: 18,
      shotsAway: 11,
      shotsOnTargetHome: 9,
      shotsOnTargetAway: 4,
      foulsHome: 12,
      foulsAway: 15,
      offsidesHome: 6,
      offsidesAway: 2,
      savesHome: 4,
      savesAway: 7,
      tacklesHome: 19,
      tacklesAway: 24,
      yellowCardsHome: 2,
      yellowCardsAway: 5,
      redCardsHome: 0,
      redCardsAway: 1,
      bigChancesHome: 6,
      bigChancesAway: 8,
      dangerousAttacksHome: 47,
      dangerousAttacksAway: 33,
    });
  });

  it('restituisce null quando la riga è assente', () => {
    expect(toStats(undefined)).toBeNull();
  });

  it('preserva zero e distingue le colonne assenti da un dato zero', () => {
    expect(toStats({ fixture_id: 2, shots_home: 0, saves_away: 0 })).toMatchObject({
      shotsHome: 0,
      savesAway: 0,
      shotsAway: null,
      savesHome: null,
    });
  });
});
