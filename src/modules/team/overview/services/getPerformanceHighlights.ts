// File: src/modules/team/overview/services/getPerformanceHighlights.ts
// Descrizione: Calcola se una squadra è tra le prime/ultime 5 per alcune metriche Performance.
// Responsabilità: Recuperare le stat di lega, ordinare per categoria e produrre highlight riassuntivi.
// Utilizzo: usato da useTeamOverview per popolare la sezione "Performance".

import { logger } from '@/core/logger/logger';
import { getTeamStatsByLeague } from '@/modules/leagues/performance/services/queries';
import type { TeamStats } from '@/modules/leagues/performance/services/schemas';

import { to } from '../i18n/register';
import type { PerformanceHighlight } from '../types';

const PERFORMANCE_FIELDS: Array<{
  key: keyof TeamStats;
  format: 'percent' | 'number';
  label: string;
}> = [
  {
    key: 'avg_possession',
    format: 'percent',
    label: to('performance.labels.possession', 'Possesso palla (%)'),
  },
  {
    key: 'avg_shots_for',
    format: 'number',
    label: to('performance.labels.shotsFor', 'Tiri effettuati'),
  },
  {
    key: 'avg_shots_against',
    format: 'number',
    label: to('performance.labels.shotsAgainst', 'Tiri subiti'),
  },
  {
    key: 'avg_shots_on_target_for',
    format: 'number',
    label: to('performance.labels.shotsOnFor', 'Tiri in porta effettuati'),
  },
  {
    key: 'avg_corners_for',
    format: 'number',
    label: to('performance.labels.cornersFor', "Calci d'angolo"),
  },
  {
    key: 'avg_fouls_for',
    format: 'number',
    label: to('performance.labels.foulsFor', 'Falli commessi'),
  },
  {
    key: 'avg_yellow_cards_for',
    format: 'number',
    label: to('performance.labels.yellowFor', 'Gialli ricevuti'),
  },
  {
    key: 'avg_red_cards_for',
    format: 'number',
    label: to('performance.labels.redFor', 'Rossi ricevuti'),
  },
];

export async function getPerformanceHighlights(
  teamId: string,
  leagueId?: string | number | null,
): Promise<PerformanceHighlight[]> {
  try {
    if (!teamId || !leagueId) return [];

    const stats = await getTeamStatsByLeague(String(leagueId), 'generale');
    if (!stats.length) return [];

    const total = stats.length;
    const teamKey = String(teamId);

    const highlights: PerformanceHighlight[] = [];

    PERFORMANCE_FIELDS.forEach((field) => {
      // Ordine decrescente: posizione 1 = valore più alto
      const sorted = [...stats].sort((a, b) => {
        const av = Number(a[field.key] ?? 0);
        const bv = Number(b[field.key] ?? 0);
        return bv - av;
      });

      // Evita highlight inutili se tutti i valori sono uguali
      const values = sorted.map((row) => Number(row[field.key] ?? 0));
      if (values.length && values.every((v) => v === values[0])) return;

      const idx = sorted.findIndex((row) => String(row.team_id) === teamKey);
      if (idx === -1) return;

      const position = idx + 1;
      const isTop = position <= 5;
      const isBottom = position >= total - 4;
      if (!isTop && !isBottom) return;

      const value = Number(sorted[idx]?.[field.key] ?? 0);

      highlights.push({
        key: field.key,
        label: field.label,
        position,
        total,
        value,
        direction: isTop ? 'top' : 'bottom',
        format: field.format,
      });
    });

    return highlights;
  } catch (err) {
    logger.error('[team.overview.getPerformanceHighlights] error', err);
    return [];
  }
}
