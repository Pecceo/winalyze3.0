// File: src/modules/match/completed/formations/services/getCardEvents.ts
// Descrizione: Service per ottenere eventi cartellini (gialli/rossi).
// Responsabilità: Query su events, filtro type card, validazione Zod e logging.

import { z } from 'zod';

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import { CardEventRow, type TCardEventRow } from './schemas';

const ResponseSchema = z.array(CardEventRow);
const SCOPE = 'Match.Completed.Formations.Cards';

const CARD_TYPES = [19, 20, 21, 1608, 1610, 1611, 1612] as const;

export async function getCardEvents(
  fixtureId: string | number,
  signal?: AbortSignal,
  client?: SupabaseClientType,
): Promise<TCardEventRow[]> {
  const supabase = client ?? getSupabaseClient();
  if (!supabase) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'NO_SUPABASE', fixtureId });
    return [];
  }

  const fixtureIdNum = Number(fixtureId);
  if (!Number.isFinite(fixtureIdNum)) {
    logger.error(`${SCOPE}.Fetch.Error`, { code: 'INVALID_FIXTURE_ID', fixtureId });
    return [];
  }

  try {
    let query = supabase
      .from('events')
      .select('player_id, minute, type')
      .eq('fixture_id', fixtureIdNum)
      .in('type', [...CARD_TYPES]);

    if (signal) {
      query = query.abortSignal(signal);
    }

    const { data, error } = await query;

    if (error) throw error;

    const parsed = ResponseSchema.safeParse(data ?? []);
    if (!parsed.success) {
      logger.error(`${SCOPE}.Fetch.Error`, {
        code: 'ZOD_INVALID',
        msg: parsed.error.message,
        fixtureId: fixtureIdNum,
      });
      return [];
    }

    logger.info(parsed.data.length === 0 ? `${SCOPE}.Fetch.Empty` : `${SCOPE}.Fetch.Success`, {
      fixtureId: fixtureIdNum,
      count: parsed.data.length,
    });

    return parsed.data;
  } catch (e) {
    logger.error(`${SCOPE}.Fetch.Error`, {
      msg: String(e),
      fixtureId: fixtureIdNum,
    });
    return [];
  }
}
