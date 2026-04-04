// File: src/modules/leagues/statistics/services/queries.ts
// Descrizione: Query verso Supabase per statistiche, con validazione Zod e mapping.
// Responsabilità: Recuperare liste di statistiche per categoria e adattarle al domain model.
// Utilizzo: Chiamato dagli hook del modulo.

import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { ls } from '../i18n/register';

import { mapRawRowToPlayerStat, type RawRow } from './adapters';
import {
  PlayerStatSchema,
  PlayerStatListSchema,
  type PlayerStat,
  type CategoryField,
} from './schemas';

const SCOPE = 'leagues.statistics';
const GK_POSITION_ID = 24;
export const LEAGUE_STATISTICS_MIN_MATCHES = 5;
const CURRENT_TEAM_CANDIDATE_LIMIT = 40;
const MIN_MATCHES_EXEMPT_FIELDS = new Set<CategoryField>(['total_goals', 'total_assists']);

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `[${SCOPE}] Supabase client non inizializzato`;
    logger.error(message);
    throw new Error(message);
  }
  return resolved;
}

function toFiniteNumber(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof DOMException ||
    (error instanceof Error && error.name === 'AbortError') ||
    String(error).includes('AbortError')
  );
}

function isCurrentTeamRow(row: RawRow): boolean {
  const statsTeamId = toFiniteNumber(row.team_id);
  const currentTeamId = toFiniteNumber(row.players?.team_id);

  // Se il provider non espone il team corrente, non scartiamo il record.
  if (statsTeamId === null || currentTeamId === null) return true;

  return statsTeamId === currentTeamId;
}

export function shouldApplyMinimumMatches(field: CategoryField): boolean {
  return !MIN_MATCHES_EXEMPT_FIELDS.has(field);
}

/**
 * Restituisce i top player per una certa categoria statistica in una lega.
 *
 * - Legge direttamente da `player_general_stats` filtrando per `league_id`.
 * - Join:
 *    - players!inner(...) → dati giocatore
 *    - teams!inner(...)   → dati squadra
 * - `excludeGK` esclude i portieri (position_id = 24).
 * - Per regola di dominio: nella categoria `minutes` i portieri NON devono comparire.
 */
export async function fetchPlayerStatsByCategory(params: {
  leagueId: string;
  field: CategoryField;
  limit: number;
  excludeGK?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<PlayerStat[]> {
  const { leagueId, field, limit, excludeGK, signal, client } = params;

  // Regola automatica: per "minutes" escludi sempre i portieri
  const shouldExcludeGK = excludeGK ?? field === 'minutes_played_avg';

  if (signal?.aborted) {
    track('Leagues.Statistics.Fetch.Timeout', { scope: SCOPE, where: 'before-query', field });
    throw new DOMException('Aborted', 'AbortError');
  }

  const supabase = getClientOrThrow(client);

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) return [];

  try {
    let query = supabase
      .from('player_general_stats')
      .select(
        `
        player_id,
        team_id,
        league_id,
        matches_played,
        ${field},
        players:players!inner(
          id,
          name,
          image_path,
          position_id,
          country_id,
          display_name,
          team_id
        ),
        teams:teams!inner(
          id,
          name,
          logo
        )
      `,
      )
      .eq('league_id', leagueIdNum)
      .not(field, 'is', null)
      .order(field, { ascending: false });

    if (shouldApplyMinimumMatches(field)) {
      query = query.gte('matches_played', LEAGUE_STATISTICS_MIN_MATCHES);
    }

    // Filtro DB (ora funziona davvero perché players è inner)
    if (shouldExcludeGK) {
      // In supabase-js v2 questo è generalmente affidabile:
      query = query.neq('players.position_id', GK_POSITION_ID);
      // Se nella tua versione non filtra, alternativa super-compatibile:
      // query = query.neq('position_id', GK_POSITION_ID, { foreignTable: 'players' });
    }

    // Manteniamo una finestra ridotta per evitare timeout del provider sul cold load.
    const { data, error } = await query.limit(Math.max(limit, CURRENT_TEAM_CANDIDATE_LIMIT));

    if (signal?.aborted) {
      track('Leagues.Statistics.Fetch.Timeout', { scope: SCOPE, where: 'after-query', field });
      throw new DOMException('Aborted', 'AbortError');
    }

    if (error) {
      logger.error(`[${SCOPE}.fetchPlayerStatsByCategory] supabase error`, error);
      throw error;
    }

    const rows = (data ?? []) as RawRow[];
    const currentTeamRows = rows.filter(isCurrentTeamRow);

    // Safety-net lato client (tieni questo: ti salva da edge-case/relazioni strane)
    const filteredRows = shouldExcludeGK
      ? currentTeamRows.filter((row) => Number(row.players?.position_id) !== GK_POSITION_ID)
      : currentTeamRows;

    const mapped = filteredRows.slice(0, limit).map((item) =>
      mapRawRowToPlayerStat(item, field, {
        unknownTeamLabel: ls('unknownTeam', 'Squadra Sconosciuta'),
      }),
    );

    const safe = PlayerStatListSchema.safeParse(mapped);
    if (safe.success) return mapped;

    const valid: PlayerStat[] = [];
    let invalidCount = 0;

    mapped.forEach((item) => {
      const parsed = PlayerStatSchema.safeParse(item);
      if (parsed.success) valid.push(parsed.data);
      else invalidCount += 1;
    });

    if (invalidCount > 0) {
      track('Leagues.Statistics.Data.InvalidRow', { scope: SCOPE, field, invalidCount });
      logger.error(
        `[${SCOPE}.fetchPlayerStatsByCategory] invalid rows discarded`,
        safe.error.flatten(),
      );
    }

    if (valid.length === 0) throw new Error('Invalid player statistics data');

    return valid;
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return [];
    }
    logger.error(`[${SCOPE}.fetchPlayerStatsByCategory] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile caricare le statistiche giocatori');
  }
}

export async function hasPlayerStatsBelowMinimumMatches(params: {
  leagueId: string;
  field: CategoryField;
  excludeGK?: boolean;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}): Promise<boolean> {
  const { leagueId, field, excludeGK, signal, client } = params;

  if (!shouldApplyMinimumMatches(field) || signal?.aborted) return false;

  const shouldExcludeGK = excludeGK ?? field === 'minutes_played_avg';
  const supabase = getClientOrThrow(client);
  const leagueIdNum = Number(leagueId);

  if (!Number.isFinite(leagueIdNum)) return false;

  try {
    let query = supabase
      .from('player_general_stats')
      .select(
        `
        player_id,
        team_id,
        matches_played,
        players:players!inner(
          id,
          position_id,
          team_id
        )
      `,
      )
      .eq('league_id', leagueIdNum)
      .not(field, 'is', null)
      .lt('matches_played', LEAGUE_STATISTICS_MIN_MATCHES)
      .order(field, { ascending: false });

    if (shouldExcludeGK) {
      query = query.neq('players.position_id', GK_POSITION_ID);
    }

    const { data, error } = await query.limit(CURRENT_TEAM_CANDIDATE_LIMIT);

    if (signal?.aborted) return false;

    if (error) {
      logger.error(`[${SCOPE}.hasPlayerStatsBelowMinimumMatches] supabase error`, error);
      throw error;
    }

    const rows = (data ?? []) as RawRow[];
    const currentTeamRows = rows.filter(isCurrentTeamRow);

    if (!shouldExcludeGK) return currentTeamRows.length > 0;

    return currentTeamRows.some((row) => Number(row.players?.position_id) !== GK_POSITION_ID);
  } catch (err) {
    if (signal?.aborted || isAbortError(err)) {
      return false;
    }
    logger.error(`[${SCOPE}.hasPlayerStatsBelowMinimumMatches] error`, err);
    throw err instanceof Error ? err : new Error('Impossibile verificare il campione minimo');
  }
}
