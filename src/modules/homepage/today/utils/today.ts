// File: src/modules/homepage/today/utils/today.ts
// Descrizione: Helper puri sullo stato delle partite (live/finale) e conteggi di giornata.
// Responsabilità: Logica testabile riusata da MatchCard, LeagueHeader e dalla banda riepilogo.

import type { Match } from '../services/schemas';

export function isLive(status?: string | null): boolean {
  return status === 'LIVE';
}

export function isFinished(status?: string | null): boolean {
  return status === 'FT';
}

export function countLiveMatches(matches: Match[]): number {
  return matches.reduce((total, match) => (isLive(match.status) ? total + 1 : total), 0);
}
