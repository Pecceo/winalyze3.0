// File: src/modules/player/form/utils/outcome.ts
// Descrizione: Deriva l'esito (vittoria/pareggio/sconfitta) di una partita dal punto di vista della squadra del giocatore.
// Responsabilità: Funzione pura e testabile usata da MatchCard e dalla sparkline della forma.

import type { TPlayerFormMatch } from '../services/schemas';

export type MatchOutcome = 'win' | 'draw' | 'loss';

export function getMatchOutcome(
  match: Pick<TPlayerFormMatch, 'status' | 'score_home' | 'score_away' | 'home_team_id'>,
  teamId: string | number,
): MatchOutcome | null {
  if (match.status !== 'FT') return null;
  const home = match.score_home;
  const away = match.score_away;
  if (typeof home !== 'number' || typeof away !== 'number') return null;

  const isHome = match.home_team_id === Number(teamId);
  const teamGoals = isHome ? home : away;
  const opponentGoals = isHome ? away : home;

  if (teamGoals > opponentGoals) return 'win';
  if (teamGoals < opponentGoals) return 'loss';
  return 'draw';
}
