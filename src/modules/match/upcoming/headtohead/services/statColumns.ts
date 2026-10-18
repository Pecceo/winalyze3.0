// File: src/modules/match/upcoming/headtohead/services/statColumns.ts
// Descrizione: Colonne di match_statistics e mapper verso il tipo di dominio.
// Responsabilità: Unico punto in cui si dichiara cosa leggiamo e come lo traduciamo.
// Utilizzo: Condiviso da getHeadToHeadMeetings e getBaselineMatches.

import type { H2HMeetingStats } from '../types/domain';

/** Riga grezza di match_statistics, ristretta alle colonne che chiediamo. */
export type StatRow = Record<string, number | null> & { fixture_id: number };

/**
 * Lista pronta per .select() di PostgREST.
 * Deve restare una stringa letterale (non il risultato di Array.join): PostgREST-js analizza
 * l'elenco delle colonne a livello di tipo e un `string` generico degraderebbe il risultato
 * di .select() a un tipo di errore generico, perdendo la tipizzazione delle righe.
 */
export const STAT_COLUMNS =
  'fixture_id,possession_home,possession_away,corners_home,corners_away,shots_home,shots_away,shots_on_target_home,shots_on_target_away,fouls_home,fouls_away,offsides_home,offsides_away,saves_home,saves_away,tackles_home,tackles_away,yellow_cards_home,yellow_cards_away,red_cards_home,red_cards_away,big_chances_home,big_chances_away,dangerous_attacks_home,dangerous_attacks_away';

/** Traduce una riga grezza nel tipo di dominio. Riga assente significa statistiche non disponibili. */
export const toStats = (row: StatRow | undefined): H2HMeetingStats | null => {
  if (!row) return null;
  return {
    possessionHome: row.possession_home ?? null,
    possessionAway: row.possession_away ?? null,
    cornersHome: row.corners_home ?? null,
    cornersAway: row.corners_away ?? null,
    shotsHome: row.shots_home ?? null,
    shotsAway: row.shots_away ?? null,
    shotsOnTargetHome: row.shots_on_target_home ?? null,
    shotsOnTargetAway: row.shots_on_target_away ?? null,
    foulsHome: row.fouls_home ?? null,
    foulsAway: row.fouls_away ?? null,
    offsidesHome: row.offsides_home ?? null,
    offsidesAway: row.offsides_away ?? null,
    savesHome: row.saves_home ?? null,
    savesAway: row.saves_away ?? null,
    tacklesHome: row.tackles_home ?? null,
    tacklesAway: row.tackles_away ?? null,
    yellowCardsHome: row.yellow_cards_home ?? null,
    yellowCardsAway: row.yellow_cards_away ?? null,
    redCardsHome: row.red_cards_home ?? null,
    redCardsAway: row.red_cards_away ?? null,
    bigChancesHome: row.big_chances_home ?? null,
    bigChancesAway: row.big_chances_away ?? null,
    dangerousAttacksHome: row.dangerous_attacks_home ?? null,
    dangerousAttacksAway: row.dangerous_attacks_away ?? null,
  };
};
