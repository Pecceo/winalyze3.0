// File: src/modules/match/completed/statistics/services/getMatchStatistics.ts
// Descrizione: Service per recuperare le statistiche di una partita terminata.
// Responsabilità: Query Supabase con timeout/abort, validazione Zod, mapping in array presentazionale.
// Utilizzo: import { getMatchStatistics } from './getMatchStatistics';

// Import helper/utilità
import { track } from '@/core/analytics';
import { logger } from '@/core/logger/logger';
import {
  getSupabaseClient,
  type Database,
  type PostgrestSingleResponse,
  type SupabaseClientType,
} from '@/core/supabase';

// Import componenti/moduli interni
import { MATCH_STATISTICS_SCOPE, MATCH_STATISTICS_TIMEOUT_MS } from '../constants/statDefinitions';
import type { StatItem } from '../types';

import { mapMatchStatisticsRowToItems } from './adapters';
import { MatchStatisticsRowSchema, StatItemsSchema } from './schemas';

type MatchStatisticsResponse = PostgrestSingleResponse<
  Database['public']['Tables']['match_statistics']['Row']
>;

// Helpers: genera un AbortSignal che si annulla su timeout o su segnale esterno.
function createAbortSignalWithTimeout(timeoutMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs);

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', () => controller.abort(externalSignal.reason), {
        once: true,
      });
    }
  }

  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeoutId),
  };
}

// Nome e ruolo: getMatchStatistics — service di fetch + adapter delle statistiche.
// Quando viene usata: hook useMatchStatistics e altre entrypoint di dominio.
// Note tecniche: typing Supabase con Database, validazione Zod e adapter dedicato.
export async function getMatchStatistics(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<StatItem[]> {
  const supabase = (client ?? getSupabaseClient()) as SupabaseClientType | null;

  if (!supabase) {
    logger.error(`${MATCH_STATISTICS_SCOPE}.Fetch.Error`, {
      fixtureId,
      error: 'no-supabase-client',
    });
    track(`${MATCH_STATISTICS_SCOPE}.Error`, {
      fixtureId,
      code: 'client',
      msg: 'no-supabase-client',
    });
    return [];
  }

  const fixtureIdStr = String(fixtureId);
  const { signal: abortSignal, clear } = createAbortSignalWithTimeout(
    MATCH_STATISTICS_TIMEOUT_MS,
    signal,
  );

  let resp: MatchStatisticsResponse;
  try {
    const baseQuery = supabase
      .from('match_statistics')
      .select('*')
      // Tipi Supabase generati: `fixture_id` è numerico.
      .eq('fixture_id', Number(fixtureIdStr));
    const query = baseQuery.abortSignal(abortSignal).single();
    resp = (await query) as MatchStatisticsResponse;
  } catch (error) {
    resp = { data: null, error } as MatchStatisticsResponse;
  } finally {
    clear();
  }

  if (resp.error) {
    const isAbortError =
      (resp.error as { name?: string; message?: string })?.name === 'AbortError' ||
      (resp.error as { message?: string })?.message === 'AbortError' ||
      (resp.error as { message?: string })?.message === 'timeout';
    if (isAbortError) {
      logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Abort`, { fixtureId: fixtureIdStr });
      return [];
    }
    logger.error(`${MATCH_STATISTICS_SCOPE}.Fetch.Error`, {
      fixtureId: fixtureIdStr,
      error: String(resp.error),
    });
    track(`${MATCH_STATISTICS_SCOPE}.Error`, {
      fixtureId: fixtureIdStr,
      code: 'fetch',
      msg: String(resp.error),
    });
    return [];
  }

  const parsed = MatchStatisticsRowSchema.safeParse(resp.data ?? {});
  if (!parsed.success) {
    logger.error(`${MATCH_STATISTICS_SCOPE}.Fetch.Error`, {
      fixtureId: fixtureIdStr,
      error: parsed.error.message,
    });
    track(`${MATCH_STATISTICS_SCOPE}.Error`, {
      fixtureId: fixtureIdStr,
      code: 'zod',
      msg: parsed.error.message,
    });
    return [];
  }

  const items = mapMatchStatisticsRowToItems(parsed.data);
  const parsedItems = StatItemsSchema.safeParse(items);

  if (!parsedItems.success) {
    logger.error(`${MATCH_STATISTICS_SCOPE}.Parse.Error`, {
      fixtureId: fixtureIdStr,
      error: parsedItems.error.message,
    });
    track(`${MATCH_STATISTICS_SCOPE}.Error`, {
      fixtureId: fixtureIdStr,
      code: 'items-zod',
      msg: parsedItems.error.message,
    });
    return [];
  }

  const normalizedItems = parsedItems.data;

  if (normalizedItems.every((it) => it.home === 0 && it.away === 0)) {
    logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdStr });
    return [];
  } else {
    logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Success`, {
      fixtureId: fixtureIdStr,
      count: normalizedItems.length,
    });
  }

  return normalizedItems;
}
