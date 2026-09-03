// File: src/modules/match/upcoming/analysis/utils/compute.ts
// Replica 1:1 della logica legacy di PreMatchAnalysisTab per garantire parità funzionale.

import type { MatchData } from '../services/schemas';
import type { AnalysisMode, LocationFilter, StatType } from '../types';

import { STAT_MAPPING } from './statMapping';

export type StatTone = 'success' | 'danger' | 'warning' | 'neutral';

export type GetStatValueParams = {
  match: MatchData;
  teamId: string;
  statType: StatType;
  mode: AnalysisMode;
  locationFilter: LocationFilter;
  isAwayStats: boolean;
  homeTeamId: string;
  awayTeamId: string;
};

export function getStatValue(params: GetStatValueParams): number | string | null {
  const { match, teamId, statType, mode, locationFilter, isAwayStats, homeTeamId } = params;
  if (!match.match_statistics) return null;

  const { homeKey, awayKey } = STAT_MAPPING[statType];
  const stats = match.match_statistics as Record<string, number | null>;
  const homeStat: number | null = (stats?.[homeKey as string] ?? null) as number | null;
  const awayStat: number | null = (stats?.[awayKey as string] ?? null) as number | null;
  const isHomeTeam = String(match.home_team_id) === String(teamId);

  if (mode === '1X2') {
    if (homeStat === null || awayStat === null) return null;
    return `${homeStat} - ${awayStat}`;
  }

  if (mode === 'U/O Partita') {
    if (homeStat === null || awayStat === null) return null;
    const total = homeStat + awayStat;
    return `${total} (${homeStat} + ${awayStat})`;
  }

  // U/O Squadra
  if (locationFilter === 'Tutte') {
    const isAnalyzingHomeTeam = String(teamId) === String(homeTeamId);
    if (!isAwayStats) {
      // Default: Effettuati per casa, Subiti per trasferta
      if (isAnalyzingHomeTeam) {
        return isHomeTeam ? homeStat : awayStat;
      } else {
        return isHomeTeam ? awayStat : homeStat;
      }
    } else {
      // Switch: Subiti per casa, Effettuati per trasferta
      if (isAnalyzingHomeTeam) {
        return isHomeTeam ? awayStat : homeStat;
      } else {
        return isHomeTeam ? homeStat : awayStat;
      }
    }
  } else {
    // Casa/Trasferta
    const isAnalyzingHomeTeam = String(teamId) === String(homeTeamId);
    if (!isAwayStats) {
      if (isAnalyzingHomeTeam) {
        // Effettuati
        return isHomeTeam ? homeStat : awayStat;
      } else {
        // Subiti
        return isHomeTeam ? awayStat : homeStat;
      }
    } else {
      if (isAnalyzingHomeTeam) {
        // Subiti
        return isHomeTeam ? awayStat : homeStat;
      } else {
        // Effettuati
        return isHomeTeam ? homeStat : awayStat;
      }
    }
  }
}

export function getNumericStatValue(params: GetStatValueParams): number | null {
  const stat = getStatValue(params);
  if (stat === null) return null;
  // Normalizzazione percentuali per Possesso Palla: clamp 0–100
  if (params.statType === 'Possesso Palla') {
    const val = typeof stat === 'number' ? stat : parseFloat(String(stat));
    if (Number.isNaN(val)) return null;
    const clamped = Math.max(0, Math.min(100, val));
    return clamped;
  }
  if (params.mode === 'U/O Partita' && typeof stat === 'string') {
    const m = stat.match(/^(\d+)/);
    const captured = m && m[1] !== undefined ? m[1] : undefined;
    return captured ? parseInt(captured, 10) : null;
  }
  return typeof stat === 'number' ? stat : null;
}

export function calculateLineStats(
  matches: MatchData[],
  ctx: Omit<GetStatValueParams, 'match'> & { lineThreshold: number },
) {
  let exceeded = 0;
  let total = 0;
  for (const match of matches) {
    const value = getNumericStatValue({ ...ctx, match });
    if (value !== null) {
      total += 1;
      if (value > ctx.lineThreshold) exceeded += 1;
    }
  }
  const percentage = total > 0 ? Math.round((exceeded / total) * 100) : 0;
  return { exceeded, total, percentage } as const;
}

export function calculateWinStats(matches: MatchData[], teamId: string, statType: StatType) {
  let wins = 0;
  let total = 0;
  for (const match of matches) {
    if (!match.match_statistics) continue;
    const { homeKey, awayKey } = STAT_MAPPING[statType];
    const stats = match.match_statistics as Record<string, number | null>;
    const homeStat = stats?.[homeKey as string] as number | null | undefined;
    const awayStat = stats?.[awayKey as string] as number | null | undefined;
    if (
      typeof homeStat !== 'number' ||
      !Number.isFinite(homeStat) ||
      typeof awayStat !== 'number' ||
      !Number.isFinite(awayStat)
    ) {
      continue;
    }
    const isHomeTeam = String(match.home_team_id) === String(teamId);
    total += 1;
    if ((isHomeTeam && homeStat > awayStat) || (!isHomeTeam && awayStat > homeStat)) {
      wins += 1;
    }
  }
  const percentage = total > 0 ? Math.round((wins / total) * 100) : 0;
  return { wins, total, percentage } as const;
}

export function getCardTone(
  match: MatchData,
  ctx: Omit<GetStatValueParams, 'match'> & { lineValue?: string | undefined },
): StatTone {
  if (ctx.mode === '1X2') {
    if (!match.match_statistics) return 'neutral';
    const { homeKey, awayKey } = STAT_MAPPING[ctx.statType];
    const stats = match.match_statistics as Record<string, number | null>;
    const homeValue = stats?.[homeKey as string] as number | null | undefined;
    const awayValue = stats?.[awayKey as string] as number | null | undefined;
    if (
      typeof homeValue !== 'number' ||
      !Number.isFinite(homeValue) ||
      typeof awayValue !== 'number' ||
      !Number.isFinite(awayValue)
    ) {
      return 'neutral';
    }
    const isHomeTeam = String(match.home_team_id) === String(ctx.teamId);
    if (homeValue === awayValue) return 'warning';
    if ((isHomeTeam && homeValue > awayValue) || (!isHomeTeam && awayValue > homeValue))
      return 'success';
    return 'danger';
  }

  if (ctx.mode === 'U/O Squadra' || ctx.mode === 'U/O Partita') {
    const threshold = parseFloat(ctx.lineValue ?? '');
    const value = getNumericStatValue({ ...ctx, match });
    if (value !== null && !Number.isNaN(threshold)) {
      return value > threshold ? 'success' : 'danger';
    }
  }
  return 'neutral';
}
