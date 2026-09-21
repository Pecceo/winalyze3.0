// File: src/modules/team/statistics/utils/rank.ts
// Descrizione: Calcolo posizione/tono in classifica di una statistica rispetto al campionato.
// Responsabilità: Logica pura riusata da StatsTable per colore valore (tone) e badge posizione.

import type { LeagueTeamStatsRow, TeamStatsRow } from '../services/schemas';

export type StatKind = 'for' | 'against' | 'possession' | 'delta';
export type StatDirection = 'higher-is-better' | 'lower-is-better';
export type RowKey = keyof TeamStatsRow | 'avg_possession_pct';
export type RankTone = 'positive' | 'negative' | 'neutral';
export type RankInfo = { tone: RankTone; position: number | null; total: number };

const RANK_EDGE_COUNT = 5;

// Stat dove "meno è meglio" (falli/fuorigioco/parate richieste): la direzione buona è invertita.
export const REVERSED_RANK_KEYS = new Set<RowKey>([
  'avg_fouls_for',
  'avg_fouls_against',
  'avg_offsides_for',
  'avg_offsides_against',
  'avg_saves_for',
  'avg_saves_against',
]);

export function getRankInfo({
  key,
  kind,
  direction,
  leagueStats,
  teamId,
}: {
  key: RowKey;
  kind: StatKind;
  direction?: StatDirection;
  leagueStats?: LeagueTeamStatsRow[];
  teamId?: string;
}): RankInfo {
  if (!leagueStats?.length || !teamId) return { tone: 'neutral', position: null, total: 0 };
  const leagueKey: keyof LeagueTeamStatsRow = key === 'avg_possession_pct' ? 'avg_possession' : key;

  // Ordinamento decrescente per valore (idx 0 = valore più alto).
  const sorted = leagueStats
    .map((row) => {
      const value = Number(row[leagueKey]);
      return Number.isFinite(value) ? { id: String(row.team_id), value } : null;
    })
    .filter((row): row is { id: string; value: number } => row !== null)
    .sort((a, b) => b.value - a.value);

  const idx = sorted.findIndex((row) => row.id === String(teamId));
  const total = sorted.length;
  if (idx < 0) return { tone: 'neutral', position: null, total };

  const topLimit = Math.min(RANK_EDGE_COUNT, total);
  const bottomStart = Math.max(topLimit, total - RANK_EDGE_COUNT);
  const isTop = idx < topLimit;
  const isBottom = idx >= bottomStart;
  const higherIsBetter = direction
    ? direction === 'higher-is-better'
    : REVERSED_RANK_KEYS.has(key)
      ? kind === 'against'
      : kind !== 'against';

  // Posizione "buona": se higherIsBetter il 1° è il valore più alto (idx 0), altrimenti il più basso.
  const position = higherIsBetter ? idx + 1 : total - idx;

  let tone: RankTone = 'neutral';
  if (isTop) tone = higherIsBetter ? 'positive' : 'negative';
  else if (isBottom) tone = higherIsBetter ? 'negative' : 'positive';

  return { tone, position, total };
}

export function getRankBarPercent(rank: Pick<RankInfo, 'position' | 'total'>): number | null {
  if (!rank.position || rank.total <= 0) return null;
  const percent = ((rank.total - rank.position + 1) / rank.total) * 100;
  return Math.round(Math.max(0, Math.min(100, percent)) * 100) / 100;
}
