// File: src/modules/match/upcoming/combined-formations/utils/stats.ts
// Risoluzione chiavi statistiche per giocatore (home/away, avg/per90, tipo stat)

// Import componenti/moduli interni
import type { AggregatedPlayerStats, PlayerView, StatType } from '../types';

export function resolveKey(
  player: PlayerView,
  matchData: { home_team_id: string | number; away_team_id: string | number },
  statType: StatType,
  isX90Mode: boolean,
): keyof NonNullable<AggregatedPlayerStats[string]> {
  const side = String(player.team_id) === String(matchData.home_team_id) ? 'home' : 'away';
  const suffix = isX90Mode ? 'per90' : 'avg';
  let metric: 'fouls' | 'fouls_drawn' | 'tackles' = 'fouls';
  if (statType === 'FALLI_FATTI') metric = 'fouls';
  else if (statType === 'FALLI_SUBITI') metric = 'fouls_drawn';
  else metric = 'tackles';
  return `${side}_${metric}_${suffix}` as keyof NonNullable<AggregatedPlayerStats[string]>;
}

export function getPlayerStatValue(
  statsMap: AggregatedPlayerStats,
  player: PlayerView,
  matchData: { home_team_id: string | number; away_team_id: string | number },
  statType: StatType,
  isX90Mode: boolean,
): number {
  const stats = statsMap[player.id];
  if (!stats) return 0;
  const key = resolveKey(player, matchData, statType, isX90Mode);
  const val = stats[key] as number | null | undefined;
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
}

// Valore "opponent-aware" per un avversario rispetto al giocatore selezionato (parità legacy)
// Esempi:
// - FALLI_FATTI: per gli avversari usiamo fouls_drawn del lato opposto al selezionato
// - FALLI_SUBITI: per gli avversari usiamo fouls del lato opposto al selezionato
// - CONTRASTI: per gli avversari usiamo tackles del lato opposto al selezionato
export function getOpponentStatValueForSelected(
  statsMap: AggregatedPlayerStats,
  opponent: PlayerView,
  selected: PlayerView | null,
  matchData: { home_team_id: string | number; away_team_id: string | number },
  statType: StatType,
  isX90Mode: boolean,
): number {
  const stats = statsMap[opponent.id];
  if (!stats) return 0;
  const selectedIsHome = selected
    ? String(selected.team_id) === String(matchData.home_team_id)
    : true;
  const side: 'home' | 'away' = selectedIsHome ? 'away' : 'home';
  const suffix = isX90Mode ? 'per90' : 'avg';
  let metric: 'fouls' | 'fouls_drawn' | 'tackles' = 'fouls';
  if (statType === 'FALLI_FATTI') metric = 'fouls_drawn';
  else if (statType === 'FALLI_SUBITI') metric = 'fouls';
  else metric = 'tackles';
  const key = `${side}_${metric}_${suffix}` as keyof NonNullable<AggregatedPlayerStats[string]>;
  const val = stats[key] as number | null | undefined;
  return typeof val === 'number' && Number.isFinite(val) ? val : 0;
}
