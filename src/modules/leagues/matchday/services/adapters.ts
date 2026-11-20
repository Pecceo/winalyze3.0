// File: src/modules/leagues/matchday/services/adapters.ts
// Descrizione: Funzioni di adattamento/normalizzazione dati Supabase -> modelli dominio.
// Responsabilità: Validare round e fixture, filtrare valori non validi, loggare anomalie senza interrompere il flusso.
// Utilizzo: import { normalizeRounds, mapFixturesSafe, normalizeRoundValue } from '@/modules/leagues/matchday/services/adapters';

// Import helper/utilità
import { logger } from '@/src/core/logger/logger';

// Import componenti/moduli interni
import {
  FixtureSchema,
  MatchdayReadModelSchema,
  RoundSchema,
  type Fixture,
  type MatchdayReadModel,
  type Round,
} from './schemas';

export type MapFixturesReason = string;
export interface MapFixturesStats {
  validCount: number;
  invalidCount: number;
  reasons: Record<MapFixturesReason, number>;
}

export interface MapFixturesOptions {
  onStats?: (stats: MapFixturesStats) => void;
  context?: { leagueId?: string; round?: string };
}

type ZodLikeIssue = {
  message?: unknown;
  path?: unknown;
};

type ZodLikeError = {
  issues?: ZodLikeIssue[];
};

function summarizeReason(error: unknown): MapFixturesReason {
  const fallback = 'unknown';
  if (!error) return fallback;
  // ZodError compatibile: preferisci il primo issue.path
  const maybeZod = error as ZodLikeError;
  const firstIssue = Array.isArray(maybeZod.issues) ? maybeZod.issues[0] : undefined;
  const issuePath = firstIssue?.path;
  const pathStr =
    Array.isArray(issuePath) && issuePath.length > 0 ? issuePath.map(String).join('.') : undefined;
  if (pathStr) return pathStr;
  if (typeof firstIssue?.message === 'string') return firstIssue.message;
  if (typeof error === 'object' && 'message' in (error as Record<string, unknown>)) {
    const msg = (error as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}

export function normalizeRoundValue(value: unknown): Round | null {
  if (value === null || value === undefined) return null;
  const raw = String(value).trim();
  if (!raw) return null;
  try {
    return RoundSchema.parse(raw);
  } catch (err) {
    logger.warn('matchday.adapters: invalid round value', { value: raw, error: err });
    return null;
  }
}

export function normalizeRounds(rows: Array<{ round: unknown }>): Round[] {
  const unique = Array.from(
    new Set(rows.map((r) => normalizeRoundValue(r.round)).filter((v): v is Round => v !== null)),
  );
  return unique.sort((a, b) => {
    const aNum = parseInt(a.replace(/\D/g, ''), 10) || 0;
    const bNum = parseInt(b.replace(/\D/g, ''), 10) || 0;
    return aNum - bNum;
  });
}

export function normalizeRoundList(values: unknown[]): Round[] {
  return values
    .map((value) => normalizeRoundValue(value))
    .filter((value): value is Round => value !== null);
}

export function toFixture(row: unknown): Fixture | null {
  const { fixture } = parseFixture(row);
  return fixture;
}

function parseFixture(row: unknown): { fixture: Fixture | null; reason?: MapFixturesReason } {
  try {
    const fixture = FixtureSchema.parse(row);
    return { fixture };
  } catch (err) {
    logger.warn('matchday.adapters: invalid fixture row', err);
    return { fixture: null, reason: summarizeReason(err) };
  }
}

export function mapFixturesSafe(rows: unknown[], opt: MapFixturesOptions = {}): Fixture[] {
  const stats: MapFixturesStats = { validCount: 0, invalidCount: 0, reasons: {} };

  const fixtures = rows
    .map((row) => {
      const { fixture, reason } = parseFixture(row);
      if (fixture) {
        stats.validCount += 1;
        return fixture;
      }
      stats.invalidCount += 1;
      if (reason) stats.reasons[reason] = (stats.reasons[reason] ?? 0) + 1;
      return null;
    })
    .filter((f): f is Fixture => f !== null);

  if (opt.onStats) opt.onStats(stats);

  if (__DEV__ && stats.invalidCount > 0) {
    logger.warn('matchday.adapters: discarded invalid fixtures', {
      context: opt.context,
      stats,
    });
  }

  return fixtures;
}

export function toMatchdayReadModel(row: unknown): MatchdayReadModel {
  const input = (row ?? {}) as {
    rounds?: unknown;
    default_round?: unknown;
    selected_round?: unknown;
    fixtures?: unknown;
  };

  const rounds = normalizeRoundList(Array.isArray(input.rounds) ? input.rounds : []);
  const defaultRound = normalizeRoundValue(input.default_round);
  const selectedRound = normalizeRoundValue(input.selected_round);
  const context = selectedRound ? { round: selectedRound } : undefined;
  const fixtures = mapFixturesSafe(Array.isArray(input.fixtures) ? input.fixtures : [], {
    ...(context ? { context } : {}),
  });

  return MatchdayReadModelSchema.parse({
    rounds,
    roundMetadata: {},
    defaultRound,
    selectedRound,
    fixtures,
  });
}

/** Parses the canonical stage/round identity returned by the APP-09 V2 RPC. */
export function toCanonicalMatchdayReadModel(row: unknown): MatchdayReadModel {
  const input = (row ?? {}) as {
    rounds?: unknown;
    default_round?: unknown;
    selected_round?: unknown;
    input_error?: unknown;
    fixtures?: unknown;
  };
  if (input.input_error === 'season_scope_conflict') {
    throw new RangeError('Selected matchday season conflicts with the active season scope');
  }
  if (input.input_error === 'incomplete_canonical_selection') {
    throw new RangeError('Selected matchday must include season, stage, and round identifiers');
  }
  const roundMetadata: Record<string, {
    stageId: string;
    seasonId: string;
    roundId: string;
    stageLabel: string | null;
    roundLabel: string;
    roundOrder: number | null;
    orderReliable: boolean;
    sequenceComplete: boolean;
    rosterComplete: boolean;
  }> = {};
  const rounds: string[] = [];

  for (const raw of Array.isArray(input.rounds) ? input.rounds : []) {
    if (!raw || typeof raw !== 'object') continue;
    const value = raw as Record<string, unknown>;
    const seasonId = normalizeRoundValue(value.season_id);
    const stageId = normalizeRoundValue(value.stage_id);
    const roundId = normalizeRoundValue(value.round_id);
    const roundLabel = normalizeRoundValue(value.round_label) ?? `Turno ${roundId ?? 'non disponibile'}`;
    if (!seasonId || !stageId || !roundId) continue;
    const key = `${seasonId}:${stageId}:${roundId}`;
    if (roundMetadata[key]) continue;
    const stageLabel = normalizeRoundValue(value.stage_label);
    const orderReliable = value.order_reliable === true;
    const roundOrder = Number(value.round_order);
    roundMetadata[key] = {
      stageId,
      seasonId,
      roundId,
      stageLabel,
      roundLabel,
      roundOrder: orderReliable && Number.isInteger(roundOrder) && roundOrder > 0 ? roundOrder : null,
      orderReliable: orderReliable && Number.isInteger(roundOrder) && roundOrder > 0,
      sequenceComplete: value.sequence_complete === true,
      rosterComplete: value.roster_complete === true,
    };
    rounds.push(key);
  }

  const validRound = (value: unknown) => {
    const token = normalizeRoundValue(value);
    return token && roundMetadata[token] ? token : null;
  };
  const defaultRound = validRound(input.default_round);
  const selectedRound = validRound(input.selected_round);
  const fixtures = mapFixturesSafe(Array.isArray(input.fixtures) ? input.fixtures : [], {
    ...(selectedRound ? { context: { round: selectedRound } } : {}),
  });

  return MatchdayReadModelSchema.parse({
    rounds,
    roundMetadata,
    defaultRound,
    selectedRound,
    fixtures,
  });
}

export type { Fixture, MatchdayReadModel, Round };
