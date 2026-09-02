// File: src/modules/team/overview/services/getTeamLeaders.ts
// Descrizione: Recupera i leader di squadra (gol, assist, rating) dalla tabella player_general_stats.
// Responsabilità: Interrogare Supabase, normalizzare i valori e applicare una soglia minima di partite giocate.
// Utilizzo: usato da useTeamOverview per popolare la sezione "Giocatori chiave".

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';
import {
  filterRowsByExactTeamCompetitionScope,
  getCompetitionLeagueIds,
  type TeamCompetitionScope,
} from '@/modules/team/common/competitionScope';
import { MINIMUM_PLAYED_MATCHES } from '@/shared/utils/minimumPlayedMatches';

import type { PlayerLeader, PlayerLeaderMetric } from '../types';

const MIN_MATCHES = MINIMUM_PLAYED_MATCHES;

type RawPlayerRow = {
  player_id?: string | number | null;
  league_id?: number | null;
  season_id?: number | null;
  matches_played?: number | null;
  total_goals?: number | null;
  total_assists?: number | null;
  rating_avg?: number | string | null;
  players?: {
    id?: string | number | null;
    name?: string | null;
    display_name?: string | null;
    image_path?: string | null;
  } | null;
};

function normalizeRow(row: RawPlayerRow) {
  const coerce = (value: unknown): number => {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
  };

  const ratingRaw = row.rating_avg;
  const rating = ratingRaw === null || ratingRaw === undefined ? null : Number(ratingRaw);

  return {
    id: String(row.player_id ?? row.players?.id ?? ''),
    matchesPlayed: coerce(row.matches_played),
    goals: coerce(row.total_goals),
    assists: coerce(row.total_assists),
    rating: Number.isFinite(rating) ? (rating as number) : null,
    name: row.players?.name ?? '',
    displayName: row.players?.display_name ?? '',
    photo: row.players?.image_path ?? null,
  };
}

function buildLeader(
  rows: Array<ReturnType<typeof normalizeRow>>,
  field: 'goals' | 'assists' | 'rating',
  metric: PlayerLeaderMetric,
): PlayerLeader | null {
  const sorted = [...rows].sort((a, b) => {
    const av = a[field] ?? 0;
    const bv = b[field] ?? 0;
    return Number(bv) - Number(av);
  });

  const leader = sorted.find((r) => {
    const value = r[field];
    if (value === null || value === undefined) return false;
    if (metric === 'rating') return r.matchesPlayed >= MIN_MATCHES;
    return r.matchesPlayed >= MIN_MATCHES && Number(value) > 0;
  });

  if (!leader) return null;

  const value = leader[field] ?? 0;

  return {
    id: leader.id,
    name: leader.name || leader.displayName || 'N/D',
    displayName: leader.displayName,
    photo: leader.photo,
    metric,
    value: Number(value),
    matchesPlayed: leader.matchesPlayed,
  };
}

export async function getTeamLeaders(
  teamId: string,
  competitionScope?: TeamCompetitionScope,
  client?: SupabaseClientType,
): Promise<PlayerLeader[]> {
  try {
    const supabase = client ?? getSupabaseClient();
    if (!teamId || !supabase) return [];

    const teamIdNum = Number(teamId);
    if (!Number.isFinite(teamIdNum)) return [];
    const singlePair = competitionScope?.mode === 'single' ? competitionScope.pairs[0] : null;
    const scopeLeagueIds = getCompetitionLeagueIds(competitionScope);

    let query = supabase
      .from('player_general_stats')
      .select(
        `
          player_id,
          league_id,
          season_id,
          matches_played,
          total_goals,
          total_assists,
          rating_avg,
          players:players!player_general_stats_player_id_fkey(id, name, display_name, image_path)
        `,
      )
      .eq('team_id', teamIdNum);

    if (singlePair?.leagueId) {
      query = query.eq('league_id', singlePair.leagueId);
      if (singlePair.seasonId) {
        query = query.eq('season_id', singlePair.seasonId);
      }
    } else if (scopeLeagueIds.length > 0) {
      query = query.in('league_id', scopeLeagueIds);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    const rows = (data ?? []) as RawPlayerRow[];
    const scopedRows = filterRowsByExactTeamCompetitionScope(
      rows,
      competitionScope,
      (row) => row,
    ).rows;
    const aggregateByPlayer = new Map<
      string,
      ReturnType<typeof normalizeRow> & { ratingNumerator: number; ratingDenominator: number }
    >();

    for (const row of scopedRows) {
      const normalized = normalizeRow(row);
      if (!normalized.id) continue;

      const current = aggregateByPlayer.get(normalized.id) ?? {
        ...normalized,
        matchesPlayed: 0,
        goals: 0,
        assists: 0,
        rating: null,
        ratingNumerator: 0,
        ratingDenominator: 0,
      };

      current.matchesPlayed += normalized.matchesPlayed;
      current.goals += normalized.goals;
      current.assists += normalized.assists;

      if (normalized.rating !== null) {
        const weight = normalized.matchesPlayed > 0 ? normalized.matchesPlayed : 1;
        current.ratingNumerator += normalized.rating * weight;
        current.ratingDenominator += weight;
      }

      if (!current.name && normalized.name) current.name = normalized.name;
      if (!current.displayName && normalized.displayName)
        current.displayName = normalized.displayName;
      if (!current.photo && normalized.photo) current.photo = normalized.photo;

      current.rating =
        current.ratingDenominator > 0 ? current.ratingNumerator / current.ratingDenominator : null;
      aggregateByPlayer.set(normalized.id, current);
    }

    const normalized = Array.from(aggregateByPlayer.values()).map((row) => ({
      id: row.id,
      matchesPlayed: row.matchesPlayed,
      goals: row.goals,
      assists: row.assists,
      rating: row.rating,
      name: row.name,
      displayName: row.displayName,
      photo: row.photo,
    }));
    if (!normalized.length) return [];

    const scorer = buildLeader(normalized, 'goals', 'goals');
    const assistant = buildLeader(normalized, 'assists', 'assists');
    const rating = buildLeader(normalized, 'rating', 'rating');

    return [scorer, assistant, rating].filter(
      (l): l is PlayerLeader => l !== null && l.id.length > 0,
    );
  } catch (err) {
    logger.error('[team.overview.getTeamLeaders] error', err);
    return [];
  }
}
