// File: src/modules/leagues/predictions/services/calibratorStore.ts
// Description: Runtime calibrator loading/caching + prediction probability calibration.

import { logger } from '@/core/logger/logger';
import type { SupabaseClientType } from '@/core/supabase';

import { fromModel, identityCalibrator, isIsotonicModel, type Calibrator } from './calibration';
import type { PredictionCard } from './engine';

type Scope = PredictionCard['scope'];

type PredictionCalibratorRow = {
  id?: number | null;
  scope?: string | null;
  market_key?: string | null;
  kind?: string | null;
  model?: unknown;
  sample_size?: number | null;
  trained_to?: string | null;
  created_at?: string | null;
};

export type RuntimeCalibrator = {
  id: number | null;
  key: string;
  calibrator: Calibrator;
  sampleSize: number;
  isFallback: boolean;
};

export type CalibrationApplyStats = {
  total: number;
  calibrated: number;
  fallback: number;
  missing: number;
  calibratedPct: number;
  fallbackRate: number;
};

export type CalibrationApplyResult = {
  cards: PredictionCard[];
  stats: CalibrationApplyStats;
};

const DEFAULT_CACHE_TTL_MS = 10 * 60 * 1000;
const DEFAULT_MIN_SAMPLE_SIZE = 120;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function asNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function toTimestamp(value: string | null) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function makeKey(scope: string, marketKey: string) {
  return `${scope}|${marketKey}`;
}

function keyFromCard(card: PredictionCard) {
  return makeKey(card.scope, String(card.marketKey));
}

function isScope(value: string | null): value is Scope {
  return value === 'team' || value === 'player' || value === 'referee' || value === 'match';
}

function chooseLatestRow(
  current: PredictionCalibratorRow | null,
  candidate: PredictionCalibratorRow,
): PredictionCalibratorRow {
  if (!current) return candidate;

  const currentTrainedTo = toTimestamp(asString(current.trained_to));
  const candidateTrainedTo = toTimestamp(asString(candidate.trained_to));
  if (candidateTrainedTo !== currentTrainedTo) {
    return candidateTrainedTo > currentTrainedTo ? candidate : current;
  }

  const currentCreatedAt = toTimestamp(asString(current.created_at));
  const candidateCreatedAt = toTimestamp(asString(candidate.created_at));
  if (candidateCreatedAt !== currentCreatedAt) {
    return candidateCreatedAt > currentCreatedAt ? candidate : current;
  }

  return asNumber(candidate.id, 0) > asNumber(current.id, 0) ? candidate : current;
}

export function buildRuntimeCalibrators(
  rows: PredictionCalibratorRow[],
  minSampleSize = DEFAULT_MIN_SAMPLE_SIZE,
): Map<string, RuntimeCalibrator> {
  const latestByKey = new Map<string, PredictionCalibratorRow>();

  for (const row of rows) {
    const scope = asString(row.scope);
    const marketKey = asString(row.market_key);
    if (!isScope(scope) || !marketKey) continue;

    const key = makeKey(scope, marketKey);
    const previous = latestByKey.get(key) ?? null;
    latestByKey.set(key, chooseLatestRow(previous, row));
  }

  const out = new Map<string, RuntimeCalibrator>();
  for (const [key, row] of latestByKey) {
    const sampleSize = Math.max(0, Math.trunc(asNumber(row.sample_size, 0)));
    const kind = asString(row.kind);
    const id = Math.trunc(asNumber(row.id, 0)) || null;

    if (sampleSize < minSampleSize) {
      out.set(key, {
        id: null,
        key,
        calibrator: identityCalibrator(),
        sampleSize,
        isFallback: true,
      });
      continue;
    }

    if (kind !== 'isotonic' || !isIsotonicModel(row.model)) {
      out.set(key, {
        id: null,
        key,
        calibrator: identityCalibrator(),
        sampleSize,
        isFallback: true,
      });
      continue;
    }

    out.set(key, {
      id,
      key,
      calibrator: fromModel(row.model),
      sampleSize,
      isFallback: false,
    });
  }

  return out;
}

export function applyCalibrationToCards(
  cards: PredictionCard[],
  calibratorsByKey: Map<string, RuntimeCalibrator>,
): CalibrationApplyResult {
  let calibrated = 0;
  let fallback = 0;
  let missing = 0;

  const out = cards.map((card) => {
    const rawProbability = clamp(asNumber(card.prob, 0), 0, 1);
    const key = keyFromCard(card);
    const runtimeCalibrator = calibratorsByKey.get(key);

    if (!runtimeCalibrator) {
      missing += 1;
      return {
        ...card,
        probRaw: rawProbability,
        prob: rawProbability,
      };
    }

    const calibratedProbability = clamp(runtimeCalibrator.calibrator.predict(rawProbability), 0, 1);
    if (runtimeCalibrator.isFallback) fallback += 1;
    else calibrated += 1;

    return {
      ...card,
      probRaw: rawProbability,
      prob: calibratedProbability,
      ...(runtimeCalibrator.id !== null ? { calibratorId: runtimeCalibrator.id } : {}),
    };
  });

  const total = cards.length;
  return {
    cards: out,
    stats: {
      total,
      calibrated,
      fallback,
      missing,
      calibratedPct: total > 0 ? calibrated / total : 0,
      fallbackRate: total > 0 ? fallback / total : 0,
    },
  };
}

export class CalibratorStore {
  private cacheExpiresAtMs = 0;

  private cache = new Map<string, RuntimeCalibrator>();

  private readonly ttlMs: number;

  private readonly minSampleSize: number;

  constructor(opt?: { ttlMs?: number; minSampleSize?: number }) {
    this.ttlMs = Math.max(10_000, Math.trunc(opt?.ttlMs ?? DEFAULT_CACHE_TTL_MS));
    this.minSampleSize = Math.max(1, Math.trunc(opt?.minSampleSize ?? DEFAULT_MIN_SAMPLE_SIZE));
  }

  private hasValidCache(nowMs: number) {
    return this.cache.size > 0 && nowMs < this.cacheExpiresAtMs;
  }

  private async loadFromDb(client: SupabaseClientType): Promise<Map<string, RuntimeCalibrator>> {
    type OrderedPredictionCalibratorsQuery = PromiseLike<{ data?: unknown[] | null }> & {
      order: (
        column: string,
        options?: { ascending?: boolean },
      ) => OrderedPredictionCalibratorsQuery;
    };

    const dynamicClient = client as unknown as {
      from: (relation: string) => {
        select: (...args: unknown[]) => OrderedPredictionCalibratorsQuery;
      };
    };

    try {
      const query = dynamicClient
        .from('prediction_calibrators')
        .select('id, scope, market_key, kind, model, sample_size, trained_to, created_at')
        .order('scope', { ascending: true })
        .order('market_key', { ascending: true })
        .order('trained_to', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: false });

      const { data } = (await query) as { data?: unknown[] | null };
      const rows = (Array.isArray(data) ? data : []) as PredictionCalibratorRow[];
      return buildRuntimeCalibrators(rows, this.minSampleSize);
    } catch (err) {
      logger.error('[leagues.predictions.calibratorStore] loadFromDb failed', {
        relation: 'prediction_calibrators',
        minSampleSize: this.minSampleSize,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      });
      return new Map();
    }
  }

  async getCalibrators(client: SupabaseClientType) {
    const nowMs = Date.now();
    if (this.hasValidCache(nowMs)) return this.cache;

    const fresh = await this.loadFromDb(client);
    this.cache = fresh;
    this.cacheExpiresAtMs = nowMs + this.ttlMs;
    return this.cache;
  }

  async apply(
    client: SupabaseClientType,
    cards: PredictionCard[],
  ): Promise<CalibrationApplyResult> {
    if (!cards.length) {
      return {
        cards: [],
        stats: {
          total: 0,
          calibrated: 0,
          fallback: 0,
          missing: 0,
          calibratedPct: 0,
          fallbackRate: 0,
        },
      };
    }

    const calibrators = await this.getCalibrators(client);
    return applyCalibrationToCards(cards, calibrators);
  }
}

const runtimeCalibratorStore = new CalibratorStore();

export async function calibratePredictionCards(
  client: SupabaseClientType,
  cards: PredictionCard[],
) {
  return runtimeCalibratorStore.apply(client, cards);
}
