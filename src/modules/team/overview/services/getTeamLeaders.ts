// File: src/modules/team/overview/services/getTeamLeaders.ts
// Descrizione: Recupera i leader di squadra (gol, assist, rating) dalla tabella player_general_stats.
// Responsabilità: Interrogare Supabase, normalizzare i valori e applicare una soglia minima di partite giocate.
// Utilizzo: usato da useTeamOverview per popolare la sezione "Giocatori chiave".

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { PlayerLeader, PlayerLeaderMetric } from '../types';

const MIN_MATCHES = 5;

type RawPlayerRow = {
  player_id?: string | number | null;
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
  leagueId?: string | number | null,
  client?: SupabaseClientType,
): Promise<PlayerLeader[]> {
  try {
    const supabase = client ?? getSupabaseClient();
    if (!teamId || !supabase) return [];

    const teamIdNum = Number(teamId);
    if (!Number.isFinite(teamIdNum)) return [];

    const leagueIdNum = leagueId !== undefined && leagueId !== null ? Number(leagueId) : null;

    let query = supabase
      .from('player_general_stats')
      .select(
        `
          player_id,
          matches_played,
          total_goals,
          total_assists,
          rating_avg,
          players:players!player_general_stats_player_id_fkey(id, name, display_name, image_path)
        `,
      )
      .eq('team_id', teamIdNum);

    if (leagueIdNum !== null && Number.isFinite(leagueIdNum)) {
      query = query.eq('league_id', leagueIdNum);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    const rows = (data ?? []) as RawPlayerRow[];
    const normalized = rows.map(normalizeRow).filter((r) => r.id);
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
