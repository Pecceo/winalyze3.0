// File: src/modules/leagues/referee/utils/averages.ts
// Descrizione: Utility per il calcolo delle medie di lega sugli arbitri.
// Responsabilità: Calcolare medie pesate sui totali di partite.
// Utilizzo: useReferees -> calculateLeagueAverages(referees).

// Import componenti/moduli interni
import type { LeagueAverages, Referee } from '../types';

export function calculateLeagueAverages(referees: Referee[]): LeagueAverages {
  if (!referees.length) {
    return { fouls: 0, yellowCards: 0, redCards: 0 };
  }

  let totalMatches = 0;
  let totalFouls = 0;
  let totalYellow = 0;
  let totalRed = 0;

  referees.forEach((ref) => {
    totalMatches += ref.matchesCount;
    totalFouls += ref.matchesCount * ref.avgFoulsPerMatch;
    totalYellow += ref.matchesCount * ref.avgYellowCardsPerMatch;
    totalRed += ref.matchesCount * ref.avgRedCardsPerMatch;
  });

  if (totalMatches === 0) {
    return { fouls: 0, yellowCards: 0, redCards: 0 };
  }

  return {
    fouls: totalFouls / totalMatches,
    yellowCards: totalYellow / totalMatches,
    redCards: totalRed / totalMatches,
  };
}
