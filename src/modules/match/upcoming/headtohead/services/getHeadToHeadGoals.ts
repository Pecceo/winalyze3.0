// File: src/modules/match/upcoming/headtohead/services/getHeadToHeadGoals.ts
// Descrizione: Recupero degli eventi gol per un insieme di partite.
// Responsabilità: Leggere events (goal, autogol, rigore) e raggrupparli per fixture.
// Utilizzo: Richiamato da useHeadToHeadGoalsQuery e dal calcolo della baseline temporale.

import { logger } from '@/core/logger/logger';
import { getSupabaseClient, type SupabaseClientType } from '@/core/supabase';

import type { H2HGoal } from '../types/domain';

const SCOPE = 'Match.PreMatch.HeadToHead.Goals';

/** 14 = gol, 15 = autogol, 16 = rigore realizzato. Copertura misurata al 95,8%. */
const GOAL_TYPES = [14, 15, 16];
const PENALTY_TYPE = 16;

export type GetHeadToHeadGoalsParams = {
  fixtureIds: number[];
  signal?: AbortSignal;
  client?: SupabaseClientType;
};

/** Chiave: fixtureId. Valore: gol ordinati per minuto. Le partite senza righe restano assenti. */
export type GoalsByFixture = Map<number, H2HGoal[]>;

export async function getHeadToHeadGoals(
  params: GetHeadToHeadGoalsParams,
): Promise<GoalsByFixture> {
  const result: GoalsByFixture = new Map();
  if (params.fixtureIds.length === 0) return result;

  const client = params.client ?? getSupabaseClient();

  const events = await client
    .from('events')
    .select('fixture_id, type, minute, participant_id')
    .in('fixture_id', params.fixtureIds)
    .in('type', GOAL_TYPES)
    .order('minute', { ascending: true })
    .abortSignal(params.signal as AbortSignal);

  if (events.error) {
    logger.warn(`${SCOPE}.EventsError`, { message: events.error.message });
    throw new Error(events.error.message);
  }

  for (const row of events.data ?? []) {
    if (row.minute === null || row.participant_id === null) continue;
    const bucket = result.get(row.fixture_id) ?? [];
    bucket.push({
      minute: row.minute,
      teamId: row.participant_id,
      penalty: row.type === PENALTY_TYPE,
    });
    result.set(row.fixture_id, bucket);
  }

  return result;
}
