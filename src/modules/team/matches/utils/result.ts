// File: src/modules/team/matches/utils/result.ts
// Descrizione: Esito partita (V/P/S) dal punto di vista della squadra + colore e lettera di fallback.
// Responsabilità: Logica pura e testabile riusata da MatchItem e dal riepilogo di stagione.

import type { TeamMatch } from '../services/schemas';

export type MatchResult = 'W' | 'D' | 'L';

export type ResultPalette = {
  win: string;
  draw: string;
  loss: string;
};

export function getMatchResult(
  match: Pick<TeamMatch, 'status' | 'home_team_id' | 'away_team_id' | 'score_home' | 'score_away'>,
  teamId: string | number,
): MatchResult | null {
  if (match.status !== 'FT') return null;
  const isHome = match.home_team_id === Number(teamId);
  const own = isHome ? match.score_home : match.score_away;
  const opponent = isHome ? match.score_away : match.score_home;
  if (own === null || own === undefined || opponent === null || opponent === undefined) {
    return null;
  }
  if (own > opponent) return 'W';
  if (own < opponent) return 'L';
  return 'D';
}

export function getResultColor(result: MatchResult, palette: ResultPalette): string {
  if (result === 'W') return palette.win;
  if (result === 'L') return palette.loss;
  return palette.draw;
}

export function getResultLetterFallback(result: MatchResult): string {
  if (result === 'W') return 'V';
  if (result === 'L') return 'S';
  return 'P';
}
