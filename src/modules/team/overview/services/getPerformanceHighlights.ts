// File: src/modules/team/overview/services/getPerformanceHighlights.ts
// Descrizione: Calcola se una squadra è tra le prime/ultime 5 per alcune metriche Performance.
// Responsabilità: Recuperare le stat di lega, ordinare per categoria e produrre highlight riassuntivi.
// Utilizzo: usato da useTeamOverview per popolare la sezione "Performance".

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import type { TeamStats } from '@/modules/leagues/performance/services/schemas';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';

import { to } from '../i18n/register';
import type { PerformanceHighlight } from '../types';

type PerformanceField = {
  key: keyof TeamStats;
  format: 'percent' | 'number';
  label: string;
};

type PerformanceStatKey =
  | 'avg_possession'
  | 'avg_shots_for'
  | 'avg_shots_against'
  | 'avg_shots_on_target_for'
  | 'avg_corners_for'
  | 'avg_fouls_for'
  | 'avg_yellow_cards_for'
  | 'avg_red_cards_for';

type PerformanceStatsRow = {
  team_id: string;
  league_id: string;
} & Record<PerformanceStatKey, number>;

type PerformanceQueryRow = {
  team_id?: unknown;
  league_id?: unknown;
} & Partial<Record<PerformanceStatKey, unknown>>;

function getPerformanceFields(): Array<PerformanceField & { key: PerformanceStatKey }> {
  return [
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
}

export async function getPerformanceHighlights(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType,
): Promise<PerformanceHighlight[]> {
  try {
    if (!teamId || competitionScope?.mode !== 'single') return [];
    const selected = competitionScope.pairs[0];
    if (!selected?.leagueId) return [];
    const supabase = client ?? getSupabaseClient();

    const fields = getPerformanceFields();
    const selectFields = fields.map((field) => field.key).join(', ');
    const runQuery = async (useSeason: boolean) => {
      let query = supabase
        .from('team_general_stats')
        .select(`team_id, league_id, season_id, ${selectFields}`)
        .eq('league_id', selected.leagueId);
      if (useSeason && selected.seasonId) {
        query = query.eq('season_id', selected.seasonId);
      }
      const { data, error } = await query;
      if (error) throw error;
      return Array.isArray(data) ? (data as PerformanceQueryRow[]) : [];
    };

    const mapStats = (rows: PerformanceQueryRow[]): PerformanceStatsRow[] =>
      rows.map((row) => {
        const metrics = {} as Record<PerformanceStatKey, number>;
        fields.forEach((field) => {
          metrics[field.key] = Number(row[field.key] ?? 0);
        });
        return {
          team_id: String(row.team_id ?? ''),
          league_id: String(row.league_id ?? ''),
          ...metrics,
        };
      });

    let stats = mapStats(await runQuery(true));
    if (!stats.length && selected.seasonId) {
      stats = mapStats(await runQuery(false));
    }

    if (!stats.length) return [];

    const total = stats.length;
    const teamKey = String(teamId);
    const performanceFields = fields;

    const highlights: PerformanceHighlight[] = [];

    performanceFields.forEach((field) => {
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
