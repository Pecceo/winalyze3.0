// File: src/modules/team/statistics/utils/rank.ts
// Descrizione: Calcolo posizione/tono in classifica di una statistica rispetto al campionato.
// Responsabilità: Logica pura riusata da StatsTable per colore valore (tone) e badge posizione.

import type { TeamStats as LeagueTeamStats } from '@/modules/leagues/performance';

import type { TeamStatsRow } from '../services/schemas';

export type StatKind = 'for' | 'against' | 'possession';
export type RowKey = keyof TeamStatsRow | 'avg_possession_pct';
export type RankTone = 'positive' | 'negative' | 'neutral';
export type RankInfo = { tone: RankTone; position: number | null; total: number };

const RANK_EDGE_COUNT = 5;

export const LEAGUE_KEY_MAP: Partial<Record<RowKey, keyof LeagueTeamStats>> = {
  avg_possession_pct: 'avg_possession',
  avg_shots_for: 'avg_shots_for',
  avg_shots_against: 'avg_shots_against',
  avg_shots_on_target_for: 'avg_shots_on_target_for',
  avg_shots_on_target_against: 'avg_shots_on_target_against',
  avg_shots_off_for: 'avg_shots_off_for',
  avg_shots_off_against: 'avg_shots_off_against',
  avg_corners_for: 'avg_corners_for',
  avg_corners_against: 'avg_corners_against',
  avg_fouls_for: 'avg_fouls_for',
  avg_fouls_against: 'avg_fouls_against',
  avg_offsides_for: 'avg_offsides_for',
  avg_offsides_against: 'avg_offsides_against',
  avg_yellow_cards_for: 'avg_yellow_cards_for',
  avg_yellow_cards_against: 'avg_yellow_cards_against',
  avg_red_cards_for: 'avg_red_cards_for',
  avg_red_cards_against: 'avg_red_cards_against',
  avg_saves_for: 'avg_saves_for',
  avg_saves_against: 'avg_saves_against',
  avg_tackles_for: 'avg_tackles_for',
  avg_tackles_against: 'avg_tackles_against',
  avg_interceptions_for: 'avg_interceptions_for',
  avg_interceptions_against: 'avg_interceptions_against',
};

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
  leagueStats,
  teamId,
}: {
  key: RowKey;
  kind: StatKind;
  leagueStats?: LeagueTeamStats[];
  teamId?: string;
}): RankInfo {
  if (!leagueStats?.length || !teamId) return { tone: 'neutral', position: null, total: 0 };
  const leagueKey = LEAGUE_KEY_MAP[key];
  if (!leagueKey) return { tone: 'neutral', position: null, total: 0 };

  // Ordinamento decrescente per valore (idx 0 = valore più alto).
  const sorted = leagueStats
    .map((row) => ({ id: String(row.team_id), value: Number(row[leagueKey] ?? 0) }))
    .sort((a, b) => b.value - a.value);

  const idx = sorted.findIndex((row) => row.id === String(teamId));
  const total = sorted.length;
  if (idx < 0) return { tone: 'neutral', position: null, total };

  const topLimit = Math.min(RANK_EDGE_COUNT, total);
  const bottomStart = Math.max(topLimit, total - RANK_EDGE_COUNT);
  const isTop = idx < topLimit;
  const isBottom = idx >= bottomStart;
  const higherIsBetter = REVERSED_RANK_KEYS.has(key) ? kind === 'against' : kind !== 'against';

  // Posizione "buona": se higherIsBetter il 1° è il valore più alto (idx 0), altrimenti il più basso.
  const position = higherIsBetter ? idx + 1 : total - idx;

  let tone: RankTone = 'neutral';
  if (isTop) tone = higherIsBetter ? 'positive' : 'negative';
  else if (isBottom) tone = higherIsBetter ? 'negative' : 'positive';

  return { tone, position, total };
}
