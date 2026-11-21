// File: src/modules/leagues/standings/services/queries.ts
// Descrizione: Query Supabase per standings con validazione Zod, logging e analytics.
// Responsabilità: Eseguire la select standings per lega e mappare goalDifference.
// Utilizzo: import { getStandingsByLeague } from './queries';

import { z } from 'zod';

import { getSupabaseClient, mapSupabaseError, type SupabaseClientType } from '@/core/supabase';
import { track } from '@/src/core/analytics';
import { getCommonAnalyticsContext } from '@/src/core/analytics/context';
import { logger } from '@/src/core/logger/logger';

import { InsufficientStandingsDataError, StandingSchema, type Standing } from './schemas';

const SCOPE = 'leagues.standings';
const PAGE_SIZE = 500;

export interface GetStandingsByLeagueParams {
  leagueId: string;
  seasonId?: string | number | null;
  signal?: AbortSignal;
  client?: SupabaseClientType;
}

function getClientOrThrow(client?: SupabaseClientType) {
  const resolved = client ?? getSupabaseClient();
  if (!resolved) {
    const message = `${SCOPE}: Supabase client non inizializzato`;
    logger.error(message);
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      reason: 'no-client',
    });
    throw new Error(message);
  }
  return resolved;
}

export async function getStandingsByLeague({
  leagueId,
  seasonId,
  signal,
  client,
}: GetStandingsByLeagueParams): Promise<Standing[]> {
  const supabase = getClientOrThrow(client);
  const common = getCommonAnalyticsContext();

  const leagueIdNum = Number(leagueId);
  if (!Number.isFinite(leagueIdNum)) {
    const message = 'ID lega non valido';
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      leagueId,
      reason: 'invalid-input',
      ...common,
    });
    throw new Error(message);
  }
  const seasonIdNum =
    seasonId === undefined || seasonId === null || seasonId === '' ? null : Number(seasonId);
  if (
    seasonId !== undefined &&
    seasonId !== null &&
    seasonId !== '' &&
    !Number.isFinite(seasonIdNum)
  ) {
    const message = 'ID stagione non valido';
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      leagueId,
      seasonId,
      reason: 'invalid-input',
      ...common,
    });
    throw new Error(message);
  }
  if (seasonIdNum === null) {
    throw new InsufficientStandingsDataError(
      'Seleziona una stagione per visualizzare la classifica.',
    );
  }

  try {
    const pages: unknown[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const baseQuery = supabase
        .from('standings')
        .select(
          'id, provider_standing_id, team_id, league_id, season_id, stage_id, stage_name, group_id, group_name, standing_rule_id, standing_rule_type_id, last_updated, position, points, played, won, draw, lost, goals_for, goals_against, form, team:teams ( id, name, logo )',
        )
        .eq('league_id', leagueIdNum)
        .eq('season_id', seasonIdNum)
        .order('id', { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);
      const abortable = baseQuery as typeof baseQuery & {
        abortSignal?: (abortSignal: AbortSignal) => typeof baseQuery;
      };
      const query = signal && abortable.abortSignal ? abortable.abortSignal(signal) : baseQuery;
      const { data, error } = await query;

      if (error) {
        const { reason, userMessage } = classifySupabaseError(
          error as unknown as Record<string, unknown>,
        );
        logger.error(`${SCOPE}: standings fetch error`, { error, reason });
        track('Leagues.Standings.Fetch.Error', {
          scope: SCOPE,
          leagueId,
          seasonId: seasonIdNum,
          reason,
          ...common,
        });
        throw new Error(userMessage);
      }

      const page = (data ?? []) as unknown[];
      pages.push(...page);
      if (page.length < PAGE_SIZE) break;
    }

    const rows = pages;
    const parsedResult = z.array(StandingSchema).safeParse(rows);
    if (!parsedResult.success) {
      logger.warn(`${SCOPE}: invalid standing rows`, {
        invalidCount: parsedResult.error.issues.length,
      });
      track('Leagues.Standings.Data.InvalidRow', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        invalidCount: parsedResult.error.issues.length,
        ...common,
      });
      throw new InsufficientStandingsDataError(
        'I dati della classifica sono incompleti o non validi per questo contesto.',
      );
    }

    const parsed: Standing[] = parsedResult.data.map((base) => ({
      ...base,
      season_id: base.season_id ?? null,
      stage_id: base.stage_id ?? null,
      stage_name: base.stage_name ?? null,
      group_id: base.group_id ?? null,
      group_name: base.group_name ?? null,
      provider_standing_id: base.provider_standing_id ?? null,
      standing_rule_id: base.standing_rule_id ?? null,
      standing_rule_type_id: base.standing_rule_type_id ?? null,
      position: base.position ?? null,
      points: base.points ?? null,
      played: base.played ?? null,
      won: base.won ?? null,
      draw: base.draw ?? null,
      lost: base.lost ?? null,
      goals_for: base.goals_for ?? null,
      goals_against: base.goals_against ?? null,
      form: base.form ?? null,
      team: base.team ?? null,
      goalDifference:
        base.goals_for !== null &&
        base.goals_for !== undefined &&
        base.goals_against !== null &&
        base.goals_against !== undefined
          ? base.goals_for - base.goals_against
          : null,
    }));

    if (parsed.length === 0) {
      track('Leagues.Standings.Fetch.Empty', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        ...common,
      });
    } else {
      track('Leagues.Standings.Fetch.Success', {
        scope: SCOPE,
        leagueId,
        seasonId: seasonIdNum,
        count: parsed.length,
        ...common,
      });
    }

    return parsed;
  } catch (err) {
    if (err instanceof InsufficientStandingsDataError) {
      throw err;
    }
    if (isAbortError(err)) {
      // Abort: non tracciare come errore user-facing
      logger.debug?.(`${SCOPE}: fetch aborted`, { leagueId });
      throw err;
    }
    const { reason, userMessage } = classifyUnexpectedError(err);
    logger.error(`${SCOPE}: standings fetch unexpected error`, { err, reason });
    track('Leagues.Standings.Fetch.Error', {
      scope: SCOPE,
      leagueId,
      seasonId: seasonIdNum,
      reason,
      ...common,
    });

    // Importante: errore vero → lo propaghiamo, non fingiamo standings vuote
    throw new Error(userMessage);
  }
}

// Helper: mappa errori supabase in categorie comprensibili e messaggi UI
type SupabaseLikeError = {
  code?: string | number;
  status?: number;
  message?: string;
};

function classifySupabaseError(error: Record<string, unknown>) {
  const e = error as SupabaseLikeError;
  const code = e.code !== undefined && e.code !== null ? String(e.code) : '';
  const status = typeof e.status === 'number' ? e.status : 0;
  const message = e.message ?? '';
  const mapped = mapSupabaseError(error);

  // Categorie comuni
  if (mapped.code === 'relation-missing' || status === 404) {
    return { reason: 'not-found', userMessage: 'Classifica non trovata per questa lega.' } as const;
  }
  if (mapped.code === 'auth') {
    return {
      reason: 'permission-denied',
      userMessage: 'Non hai i permessi per vedere questa classifica.',
    } as const;
  }
  if (status === 429) {
    return { reason: 'rate-limit', userMessage: 'Troppe richieste. Riprova tra poco.' } as const;
  }
  if (code === '22P02') {
    return { reason: 'validation', userMessage: 'Dati non validi per la classifica.' } as const;
  }
  if (mapped.code === 'timeout') {
    return { reason: 'timeout', userMessage: 'Timeout nel caricamento della classifica.' } as const;
  }
  const msg = typeof message === 'string' ? message.toLowerCase() : '';
  if (mapped.code === 'network' || msg.includes('fetch') || msg.includes('network')) {
    return {
      reason: 'network',
      userMessage: 'Problema di rete. Controlla la connessione e riprova.',
    } as const;
  }
  return { reason: 'supabase-error', userMessage: 'Impossibile caricare la classifica.' } as const;
}

function classifyUnexpectedError(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (msg.toLowerCase().includes('network')) {
    return {
      reason: 'network',
      userMessage: 'Problema di rete. Controlla la connessione e riprova.',
    } as const;
  }
  return {
    reason: 'unexpected-error',
    userMessage: 'Si è verificato un errore imprevisto.',
  } as const;
}

function isAbortError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  const maybe = err as { name?: string };
  return maybe?.name === 'AbortError';
}
