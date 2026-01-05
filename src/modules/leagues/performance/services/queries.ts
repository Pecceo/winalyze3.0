// File: src/modules/leagues/performance/services/queries.ts
// Descrizione: Servizi di accesso dati Performance (team stats) via Supabase con validazione Zod e tracking analytics.
// Responsabilità: Fornire funzioni pure async per recupero e adattamento dei dati delle performance team per una league e vista (view mode).
// Utilizzo: Invocato da hook useTeamPerformance per ottenere TeamStats tipizzati; non contiene logica di presentazione.
// Note: Gestione errori con logger + track; validazione row-by-row per resilienza contro dati parziali.

// Import core (analytics, logger, supabase client)
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

// Import schema/adapters modulo
import {
  RawTeamStatsSchema,
  adaptTeamStats,
  type TeamStats,
  type ViewMode,
} from './schemas';

// Costanti dominio
const SCOPE = 'leagues.performance';

function createAbortError() {
  const abortError = new Error('Aborted');
  abortError.name = 'AbortError';
  return abortError;
}

// Tipi interni
type StatsTable = 'team_home_stats' | 'team_away_stats' | 'team_general_stats';

// Mapping view mode -> tabella Supabase
function tableFor(mode: ViewMode): StatsTable {
  switch (mode) {
    case 'casa':
      return 'team_home_stats';
    case 'trasferta':
      return 'team_away_stats';
    case 'generale':
    default:
      return 'team_general_stats';
  }
}

// Recupero client supabase oppure eccezione (fail-fast)
function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    track('Leagues.Performance.Fetch.Error', {
      scope: SCOPE,
      reason: 'no-client',
    });
    throw new Error(message);
  }
  return resolved;
}

// Contratto: getTeamStatsByLeague
// Input: leagueId (string), mode (ViewMode)
// Output: Promise<TeamStats[]> adattati e validati; può restituire [] se nessun dato.
// Errori: rilancia error original Supabase o Error generico; tracking eseguito per success/empty/error.
export async function getTeamStatsByLeague(
  leagueId: string,
  mode: ViewMode,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TeamStats[]> {
  const started = Date.now();
  const supabase = getClientOrThrow(client);
  const table = tableFor(mode);
  const leagueIdNum = Number(leagueId);

  // Early abort check (LP-007): non restituisce [] per evitare stato Empty
  if (signal?.aborted) {
    track('Leagues.Performance.Fetch.Abort', { leagueId, mode, table, ms: 0 });
    throw createAbortError();
  }

  try {
    if (!Number.isFinite(leagueIdNum)) {
      track('Leagues.Performance.Fetch.Empty', {
        leagueId,
        mode,
        table,
        ms: Date.now() - started,
        reason: 'invalid-league-id',
      });
      return [];
    }

    const { data, error } = await supabase
      .from(table)
      .select('*, team:teams(id, name, logo)')
      .eq('league_id', leagueIdNum);

    if (signal?.aborted) {
      track('Leagues.Performance.Fetch.Abort', { leagueId, mode, table, ms: Date.now() - started });
      throw createAbortError();
    }

    if (error) throw error;

    const rows = (data ?? []) as unknown[];

    const parsed: TeamStats[] = rows
      .map((row): TeamStats | null => {
        const safe = RawTeamStatsSchema.safeParse(row);
        if (!safe.success) {
          logger.warn(`${SCOPE}: invalid row`, safe.error.flatten());
          return null;
        }
        // Nessun any — adattiamo con tipo esplicito
        return adaptTeamStats(safe.data);
      })
      .filter((item: TeamStats | null): item is TeamStats => item !== null);

    const ms = Date.now() - started;

    if (parsed.length === 0) {
      track('Leagues.Performance.Fetch.Empty', {
        leagueId,
        mode,
        table,
        ms,
      });
    } else {
      track('Leagues.Performance.Fetch.Success', {
        leagueId,
        mode,
        table,
        ms,
        count: parsed.length,
      });
    }

    return parsed;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      // Abort: già tracciato, evitiamo error tracking per non far comparire stato error/empty
      throw err;
    }
    const ms = Date.now() - started;
    logger.error(`${SCOPE}: fetch error`, err);
    track('Leagues.Performance.Fetch.Error', {
      leagueId,
      mode,
      table,
      ms,
    });
    throw err instanceof Error ? err : new Error('Impossibile caricare le performance dei team');
  }
}

// Esportazioni: named export getTeamStatsByLeague.
