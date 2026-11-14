// File: src/modules/homepage/today/utils/today.ts
// Descrizione: Helper puri sullo stato delle partite (live/finale) e conteggi di giornata.
// Responsabilità: Logica testabile riusata da MatchCard, LeagueHeader e dalla banda riepilogo.

import type { Match } from '../services/schemas';

export type TodayPhase = 'upcoming' | 'finished' | 'special' | 'unknown';
export type TodayFilter = 'all' | 'live' | 'upcoming' | 'finished';

// PEN is ambiguous in the provider's short labels; neither it nor INT can prove a final.
export function classifyTodayStatus(status?: string | null): TodayPhase {
  const value = status?.trim().toUpperCase() ?? '';
  if (['NS', 'SCHEDULED', 'NOT_STARTED'].includes(value)) return 'upcoming';
  if (['FT', 'AET', 'FTP', 'FT_PEN'].includes(value)) return 'finished';
  if (['POST', 'POSTPONED', 'SUSP', 'SUSPENDED', 'CANCL', 'CANC', 'CANCELLED', 'ABAN', 'ABANDONED', 'DELAYED', 'DELA', 'AWARDED', 'AWAR', 'WO', 'INT', 'INTERRUPTED'].includes(value)) return 'special';
  return 'unknown';
}

export function filterTodayMatches(matches: readonly Match[], filter: TodayFilter): Match[] {
  if (filter === 'all') return [...matches];
  if (filter === 'live') return matches.filter((match) => isLive(match.status));
  return matches.filter((match) => classifyTodayStatus(match.status) === filter);
}

const PRIORITY_LEAGUES = ['8', '564', '384', '82', '301', '72', '462'];

export function buildTodaySections(matches: readonly Match[], favoriteIds: readonly string[]) {
  const favorites = new Set(favoriteIds);
  const groups = new Map<string, Match[]>();
  for (const match of matches) {
    const id = match.league?.id || 'unknown';
    const group = groups.get(id) ?? [];
    group.push(match);
    groups.set(id, group);
  }
  const dateValue = (match: Match) => {
    const timestamp = match.date ? Date.parse(match.date) : NaN;
    return Number.isFinite(timestamp) ? timestamp : Number.MAX_SAFE_INTEGER;
  };
  return [...groups].map(([leagueId, items]) => {
    const sorted = [...items].sort((a, b) => dateValue(a) - dateValue(b) || a.id.localeCompare(b.id));
    return { leagueId, matches: sorted, firstTs: dateValue(sorted[0]!), defaultOpen: favorites.has(leagueId) || PRIORITY_LEAGUES.includes(leagueId) };
  }).sort((a, b) => {
    const fav = Number(favorites.has(b.leagueId)) - Number(favorites.has(a.leagueId));
    if (fav) return fav;
    if (favorites.has(a.leagueId)) {
      const name = (a.matches[0]?.league?.name ?? '').localeCompare(b.matches[0]?.league?.name ?? '', undefined, { sensitivity: 'base' });
      return name || a.leagueId.localeCompare(b.leagueId);
    }
    const ai = PRIORITY_LEAGUES.indexOf(a.leagueId);
    const bi = PRIORITY_LEAGUES.indexOf(b.leagueId);
    if (ai !== -1 || bi !== -1) return (ai === -1 ? Infinity : ai) - (bi === -1 ? Infinity : bi);
    return a.firstTs - b.firstTs || a.leagueId.localeCompare(b.leagueId);
  });
}

export function isLive(status?: string | null): boolean {
  return status === 'LIVE';
}

export function isFinished(status?: string | null): boolean {
  return status === 'FT';
}

export function countLiveMatches(matches: Match[]): number {
  return matches.reduce((total, match) => (isLive(match.status) ? total + 1 : total), 0);
}
