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
  RawTeamMatchFlowStatsSchema,
  RawTeamStatsSchema,
  adaptTeamStats,
  type RawTeamMatchFlowStats,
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
type FlowVenue = 'general' | 'home' | 'away';
type SeasonIdInput = string | number | null | undefined;

type TeamStatsQueryOptions = {
  client?: SupabaseClientType | undefined;
  seasonId?: SeasonIdInput;
  signal?: AbortSignal | undefined;
};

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

function venueFor(mode: ViewMode): FlowVenue {
  switch (mode) {
    case 'casa':
      return 'home';
    case 'trasferta':
      return 'away';
    case 'generale':
    default:
      return 'general';
  }
}

function scopeKey(teamId: string, leagueId: string, seasonId: string | null | undefined): string {
  return `${teamId}:${leagueId}:${seasonId ?? 'all'}`;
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

function toOptionalSeasonNumber(value: SeasonIdInput): number | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

function resolveOptions(
  signalOrOpts?: AbortSignal | TeamStatsQueryOptions,
  legacyClient?: SupabaseClientType,
): TeamStatsQueryOptions {
  if (
    signalOrOpts &&
    typeof signalOrOpts === 'object' &&
    'aborted' in signalOrOpts &&
    typeof signalOrOpts.aborted === 'boolean'
  ) {
    return { client: legacyClient, signal: signalOrOpts as AbortSignal };
  }

  return { ...(signalOrOpts ?? {}), ...(legacyClient ? { client: legacyClient } : {}) };
}

// Contratto: getTeamStatsByLeague
// Input: leagueId (string), mode (ViewMode)
// Output: Promise<TeamStats[]> adattati e validati; può restituire [] se nessun dato.
// Errori: rilancia error original Supabase o Error generico; tracking eseguito per success/empty/error.
export async function getTeamStatsByLeague(
  leagueId: string,
  mode: ViewMode,
  signalOrOpts?: AbortSignal | TeamStatsQueryOptions,
  client?: SupabaseClientType,
): Promise<TeamStats[]> {
  const started = Date.now();
  const opts = resolveOptions(signalOrOpts, client);
  const supabase = getClientOrThrow(opts.client);
  const table = tableFor(mode);
  const leagueIdNum = Number(leagueId);
  const seasonIdNum = toOptionalSeasonNumber(opts.seasonId);

  // Early abort check (LP-007): non restituisce [] per evitare stato Empty
  if (opts.signal?.aborted) {
    track('Leagues.Performance.Fetch.Abort', {
      leagueId,
      mode,
      seasonId: seasonIdNum,
      table,
      ms: 0,
    });
    throw createAbortError();
  }

  try {
    if (!Number.isFinite(leagueIdNum)) {
      track('Leagues.Performance.Fetch.Empty', {
        leagueId,
        mode,
        seasonId: seasonIdNum,
        table,
        ms: Date.now() - started,
        reason: 'invalid-league-id',
      });
      return [];
    }

    if (
      opts.seasonId !== null &&
      opts.seasonId !== undefined &&
      opts.seasonId !== '' &&
      !Number.isFinite(seasonIdNum)
    ) {
      track('Leagues.Performance.Fetch.Empty', {
        leagueId,
        mode,
        seasonId: opts.seasonId,
        table,
        ms: Date.now() - started,
        reason: 'invalid-season-id',
      });
      return [];
    }

    let baseQuery = supabase
      .from(table)
      .select('*, team:teams(id, name, logo)')
      .eq('league_id', leagueIdNum);
    let flowQuery = supabase
      .from('team_match_flow_stats')
      .select(
        'team_id, league_id, season_id, venue, avg_dangerous_attacks_for, avg_passes_for, pass_accuracy_for_pct, cross_accuracy_for_pct',
      )
      .eq('league_id', leagueIdNum)
      .eq('venue', venueFor(mode));

    if (seasonIdNum !== null) {
      baseQuery = baseQuery.eq('season_id', seasonIdNum);
      flowQuery = flowQuery.eq('season_id', seasonIdNum);
    }

    const [baseResult, flowResult] = await Promise.all([baseQuery, flowQuery]);

    if (opts.signal?.aborted) {
      track('Leagues.Performance.Fetch.Abort', {
        leagueId,
        mode,
        seasonId: seasonIdNum,
        table,
        ms: Date.now() - started,
      });
      throw createAbortError();
    }

    if (baseResult.error) throw baseResult.error;
    if (flowResult.error) throw flowResult.error;

    const rows = (baseResult.data ?? []) as unknown[];
    const flowRows = ((flowResult.data ?? []) as unknown[])
      .map((row): RawTeamMatchFlowStats | null => {
        const safe = RawTeamMatchFlowStatsSchema.safeParse(row);
        if (!safe.success) {
          logger.warn(`${SCOPE}: invalid match-flow row`, safe.error.flatten());
          return null;
        }
        return safe.data;
      })
      .filter((row): row is RawTeamMatchFlowStats => row !== null);
    const flowByScope = new Map(
      flowRows.map((row) => [scopeKey(row.team_id, row.league_id, row.season_id), row]),
    );

    const parsed: TeamStats[] = rows
      .map((row): TeamStats | null => {
        const safe = RawTeamStatsSchema.safeParse(row);
        if (!safe.success) {
          logger.warn(`${SCOPE}: invalid row`, safe.error.flatten());
          return null;
        }
        // Nessun any — adattiamo con tipo esplicito
        const adapted = adaptTeamStats(safe.data);
        const flow = flowByScope.get(
          scopeKey(adapted.team_id, adapted.league_id, adapted.season_id),
        );
        return {
          ...adapted,
          avg_dangerous_attacks_for: flow?.avg_dangerous_attacks_for ?? null,
          avg_passes_for: flow?.avg_passes_for ?? null,
          pass_accuracy_for_pct: flow?.pass_accuracy_for_pct ?? null,
          cross_accuracy_for_pct: flow?.cross_accuracy_for_pct ?? null,
        };
      })
      .filter((item: TeamStats | null): item is TeamStats => item !== null);

    const ms = Date.now() - started;

    if (parsed.length === 0) {
      track('Leagues.Performance.Fetch.Empty', {
        leagueId,
        mode,
        seasonId: seasonIdNum,
        table,
        ms,
      });
    } else {
      track('Leagues.Performance.Fetch.Success', {
        leagueId,
        mode,
        seasonId: seasonIdNum,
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
      seasonId: seasonIdNum,
      table,
      ms,
    });
    throw err instanceof Error ? err : new Error('Impossibile caricare le performance dei team');
  }
}

// Esportazioni: named export getTeamStatsByLeague.
