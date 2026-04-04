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
import {
  createMatchCompletedEmptyResult,
  createMatchCompletedErrorResult,
  createMatchCompletedSuccessResult,
} from '@/modules/match/completed/shared/queryContract';

// Import componenti/moduli interni
import { MATCH_STATISTICS_SCOPE, MATCH_STATISTICS_TIMEOUT_MS } from '../constants/statDefinitions';
import type { MatchStatisticsResult } from '../types';

import { mapMatchStatisticsRowToItems } from './adapters';
import { MatchStatisticsRowSchema, StatItemsSchema } from './schemas';

type MatchStatisticsResponse = PostgrestSingleResponse<
  Database['public']['Tables']['match_statistics']['Row']
>;

type UnknownErrorInfo = {
  message: string;
  name?: string;
  code?: string;
  details?: string;
  hint?: string;
};

function getUnknownErrorInfo(error: unknown): UnknownErrorInfo {
  if (error instanceof Error) {
    return {
      message: error.message,
      name: error.name,
    };
  }

  if (error && typeof error === 'object') {
    const obj = error as Record<string, unknown>;
    const message =
      typeof obj.message === 'string'
        ? obj.message
        : (() => {
            try {
              return JSON.stringify(obj);
            } catch {
              return '[unserializable-error-object]';
            }
          })();

    return {
      message,
      name: typeof obj.name === 'string' ? obj.name : undefined,
      code: typeof obj.code === 'string' ? obj.code : undefined,
      details: typeof obj.details === 'string' ? obj.details : undefined,
      hint: typeof obj.hint === 'string' ? obj.hint : undefined,
    };
  }

  return { message: String(error) };
}

function isNoRowsSingleError(info: UnknownErrorInfo) {
  if (info.code === 'PGRST116') return true;
  const details = (info.details ?? '').toLowerCase();
  const message = info.message.toLowerCase();
  return (
    details.includes('0 rows') ||
    message.includes('json object requested') ||
    message.includes('no rows')
  );
}

// Helpers: genera un AbortSignal che si annulla su timeout o su segnale esterno.
function createAbortSignalWithTimeout(timeoutMs: number, externalSignal?: AbortSignal) {
  const controller = new AbortController();
  let timedOut = false;
  let externallyAborted = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort(new Error('timeout'));
  }, timeoutMs);

  if (externalSignal) {
    if (externalSignal.aborted) {
      externallyAborted = true;
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener(
        'abort',
        () => {
          externallyAborted = true;
          controller.abort(externalSignal.reason);
        },
        {
          once: true,
        },
      );
    }
  }

  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeoutId),
    didTimeout: () => timedOut,
    wasExternallyAborted: () => externallyAborted,
  };
}

// Nome e ruolo: getMatchStatistics — service di fetch + adapter delle statistiche.
// Quando viene usata: hook useMatchStatistics e altre entrypoint di dominio.
// Note tecniche: typing Supabase con Database, validazione Zod e adapter dedicato.
export async function getMatchStatistics(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<MatchStatisticsResult> {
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
    return createMatchCompletedErrorResult('no-supabase-client', 'client');
  }

  const fixtureIdStr = String(fixtureId);
  const {
    clear,
    didTimeout,
    signal: abortSignal,
    wasExternallyAborted,
  } = createAbortSignalWithTimeout(MATCH_STATISTICS_TIMEOUT_MS, signal);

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
    const errorInfo = getUnknownErrorInfo(resp.error);
    const isAbortError =
      errorInfo.name === 'AbortError' ||
      errorInfo.message === 'AbortError' ||
      errorInfo.message === 'timeout';

    if (isAbortError) {
      if (didTimeout()) {
        logger.error(`${MATCH_STATISTICS_SCOPE}.Fetch.Error`, {
          fixtureId: fixtureIdStr,
          error: 'timeout',
        });
        track(`${MATCH_STATISTICS_SCOPE}.Error`, {
          fixtureId: fixtureIdStr,
          code: 'timeout',
          msg: 'timeout',
        });
        return createMatchCompletedErrorResult('timeout', 'timeout');
      }

      logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Abort`, {
        fixtureId: fixtureIdStr,
        external: wasExternallyAborted(),
      });
      return createMatchCompletedEmptyResult();
    }

    if (isNoRowsSingleError(errorInfo)) {
      logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Empty`, {
        fixtureId: fixtureIdStr,
        reason: 'no_rows',
      });
      return createMatchCompletedEmptyResult();
    }

    logger.error(`${MATCH_STATISTICS_SCOPE}.Fetch.Error`, {
      fixtureId: fixtureIdStr,
      error: errorInfo.message,
      code: errorInfo.code,
      details: errorInfo.details,
      hint: errorInfo.hint,
    });
    track(`${MATCH_STATISTICS_SCOPE}.Error`, {
      fixtureId: fixtureIdStr,
      code: 'fetch',
      msg: errorInfo.message,
    });
    return createMatchCompletedErrorResult(errorInfo.message, 'fetch');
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
    return createMatchCompletedErrorResult(parsed.error.message, 'zod');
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
    return createMatchCompletedErrorResult(parsedItems.error.message, 'items-zod');
  }

  const normalizedItems = parsedItems.data;

  if (normalizedItems.every((it) => it.home === 0 && it.away === 0)) {
    logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Empty`, { fixtureId: fixtureIdStr });
    return createMatchCompletedEmptyResult();
  }

  logger.info(`${MATCH_STATISTICS_SCOPE}.Fetch.Success`, {
    fixtureId: fixtureIdStr,
    count: normalizedItems.length,
  });

  return createMatchCompletedSuccessResult(normalizedItems);
}
