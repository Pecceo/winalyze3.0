// File: src/modules/match/upcoming/combined-formations/utils/predictions.ts
// Generazione predizioni testuali con soglie e dedup

// Import helper/utilità
import { cf } from '../i18n/register';
import type { AggregatedPlayerStats, PlayerView, StatType } from '../types';

// Import componenti/moduli interni
import { buildCartesianMap, findNearbyPlayersCartesian } from './geometry';
import { getOpponentStatValueForSelected, getPlayerStatValue } from './stats';

export type Prediction = { id: string; text: string };

export function generatePredictions(
  allPlayers: PlayerView[],
  homePlayers: PlayerView[],
  awayPlayers: PlayerView[],
  matchData: { home_team_id: string | number; away_team_id: string | number },
  statsMap: AggregatedPlayerStats,
  statType: StatType,
  isX90: boolean,
  max = 15,
): string[] {
  const results: string[] = [];
  const PLAYER_TH = statType === 'CONTRASTI' ? 2.0 : 1.5;
  const OPP_TH = PLAYER_TH;
  const coordsMap = buildCartesianMap(allPlayers, homePlayers, awayPlayers, matchData);

  for (const player of allPlayers.filter((p) => p.row !== 1)) {
    const nearby = findNearbyPlayersCartesian(
      player,
      allPlayers,
      homePlayers,
      awayPlayers,
      matchData,
      undefined,
      coordsMap,
    );
    if (!nearby.length) continue;

    const playerVal = getPlayerStatValue(statsMap, player, matchData, statType, isX90);
    if (playerVal === 0) continue;

    const oppVals = nearby
      .map((opp) =>
        getOpponentStatValueForSelected(statsMap, opp, player, matchData, statType, isX90),
      )
      .filter((v) => v > 0);
    if (!oppVals.length) continue;
    const avgOpp = oppVals.reduce((s, v) => s + v, 0) / oppVals.length;

    const isPlayerHigh = playerVal >= PLAYER_TH;
    const isOppHigh = avgOpp >= OPP_TH;

    let text: string | null = null;
    const playerValue = playerVal.toFixed(2);
    const opponentValue = avgOpp.toFixed(2);

    if (statType === 'FALLI_FATTI') {
      if (isPlayerHigh && isOppHigh)
        text = cf(
          'predictions.fouls_both_high',
          `${player.name} (${playerValue} falli/partita) potrebbe commettere diversi falli: i vicini avversari subiscono mediamente ${opponentValue} falli.`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
      else if (isPlayerHigh && !isOppHigh)
        text = cf(
          'predictions.fouls_player_high',
          `${player.name} (${playerValue} falli/partita) potrebbe trovare meno contatti: i vicini avversari subiscono solo ${opponentValue} falli.`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
      else if (!isPlayerHigh && isOppHigh)
        text = cf(
          'predictions.fouls_opponent_high',
          `${player.name} commette pochi falli (${playerValue}/partita), ma i vicini avversari subiscono molti falli (${opponentValue}).`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
    } else if (statType === 'FALLI_SUBITI') {
      if (isPlayerHigh && isOppHigh)
        text = cf(
          'predictions.fouled_both_high',
          `${player.name} (${playerValue} falli subiti/partita) potrebbe essere spesso fermato fallosamente: i vicini avversari commettono ${opponentValue} falli in media.`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
      else if (isPlayerHigh && !isOppHigh)
        text = cf(
          'predictions.fouled_player_high',
          `${player.name} subisce molti falli (${playerValue}/partita), ma i vicini avversari commettono solo ${opponentValue} falli.`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
      else if (!isPlayerHigh && isOppHigh)
        text = cf(
          'predictions.fouled_opponent_high',
          `${player.name} subisce pochi falli (${playerValue}/partita), ma i vicini avversari sono aggressivi (${opponentValue} falli).`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
    } else {
      // CONTRASTI
      if (isPlayerHigh && isOppHigh)
        text = cf(
          'predictions.tackles_both_high',
          `${player.name} (${playerValue} contrasti/partita) giocherà in una zona molto combattuta (avversari ${opponentValue} contrasti).`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
      else if (isPlayerHigh && !isOppHigh)
        text = cf(
          'predictions.tackles_player_high',
          `${player.name} è molto attivo nei contrasti (${playerValue}/partita) contro avversari meno fisici (${opponentValue}).`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
      else if (!isPlayerHigh && isOppHigh)
        text = cf(
          'predictions.tackles_opponent_high',
          `${player.name} effettua pochi contrasti (${playerValue}/partita) contro avversari aggressivi (${opponentValue}).`,
          { name: player.name, playerValue, opponentAvg: opponentValue },
        );
    }

    if (text) results.push(text);
  }

  return Array.from(new Set(results)).slice(0, max);
}
