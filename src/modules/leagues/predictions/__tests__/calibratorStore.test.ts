import { logger } from '@/core/logger/logger';

import {
  applyCalibrationToCards,
  buildRuntimeCalibrators,
  CalibratorStore,
} from '../services/calibratorStore';
import type { PredictionCard } from '../services/engine';

jest.mock('@/core/logger/logger', () => ({
  logger: {
    error: jest.fn(),
  },
}));

function mkCard(partial: Partial<PredictionCard>): PredictionCard {
  return {
    id: partial.id ?? `id-${Math.random()}`,
    scope: partial.scope ?? 'team',
    marketKey: partial.marketKey ?? 'team_shots',
    fixtureId: partial.fixtureId ?? 1,
    entityId: partial.entityId ?? 10,
    ...(typeof partial.teamId === 'number' ? { teamId: partial.teamId } : {}),
    ...(partial.side ? { side: partial.side } : {}),
    direction: partial.direction ?? 'over',
    line: partial.line ?? 9.5,
    expected: partial.expected ?? 10,
    prob: partial.prob ?? 0.6,
    confidence: partial.confidence ?? 60,
    title: partial.title ?? 'title',
    subtitle: partial.subtitle ?? 'subtitle',
    reasons: partial.reasons ?? [],
    tags: partial.tags ?? [],
  };
}

describe('calibrator store', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('buildRuntimeCalibrators picks latest model per key including match scope', () => {
    const map = buildRuntimeCalibrators(
      [
        {
          id: 1,
          scope: 'match',
          market_key: 'match_total_shots',
          kind: 'isotonic',
          sample_size: 240,
          trained_to: '2025-01-01',
          created_at: '2025-01-01T00:00:00.000Z',
          model: {
            kind: 'isotonic',
            blocks: [{ xMin: 0, xMax: 1, y: 0.2 }],
          },
        },
        {
          id: 2,
          scope: 'match',
          market_key: 'match_total_shots',
          kind: 'isotonic',
          sample_size: 260,
          trained_to: '2025-02-01',
          created_at: '2025-02-01T00:00:00.000Z',
          model: {
            kind: 'isotonic',
            blocks: [{ xMin: 0, xMax: 1, y: 0.8 }],
          },
        },
      ],
      120,
    );

    const calibrator = map.get('match|match_total_shots');
    expect(calibrator?.id).toBe(2);
    expect(calibrator?.isFallback).toBe(false);
    expect(calibrator?.calibrator.predict(0.4)).toBeCloseTo(0.8, 8);
  });

  test('buildRuntimeCalibrators falls back to identity on low sample or invalid model', () => {
    const map = buildRuntimeCalibrators(
      [
        {
          id: 10,
          scope: 'player',
          market_key: 'player_shots',
          kind: 'isotonic',
          sample_size: 60,
          model: {
            kind: 'isotonic',
            blocks: [{ xMin: 0, xMax: 1, y: 0.9 }],
          },
        },
        {
          id: 11,
          scope: 'team',
          market_key: 'team_corners',
          kind: 'isotonic',
          sample_size: 200,
          model: {
            kind: 'platt',
          },
        },
      ],
      120,
    );

    expect(map.get('player|player_shots')?.isFallback).toBe(true);
    expect(map.get('team|team_corners')?.isFallback).toBe(true);
  });

  test('applyCalibrationToCards maps prob_raw to prob_cal and keeps identity fallback', () => {
    const cards = [
      mkCard({
        id: 'a',
        scope: 'team',
        marketKey: 'team_shots',
        prob: 0.41,
      }),
      mkCard({
        id: 'b',
        scope: 'team',
        marketKey: 'team_corners',
        prob: 0.63,
      }),
    ];

    const calibrators = buildRuntimeCalibrators([
      {
        id: 2,
        scope: 'team',
        market_key: 'team_shots',
        kind: 'isotonic',
        sample_size: 200,
        model: {
          kind: 'isotonic',
          blocks: [{ xMin: 0, xMax: 1, y: 0.7 }],
        },
      },
    ]);

    const out = applyCalibrationToCards(cards, calibrators);
    const calibratedCard = out.cards.find((card) => card.id === 'a');
    const missingCard = out.cards.find((card) => card.id === 'b');

    expect(calibratedCard?.probRaw).toBeCloseTo(0.41, 8);
    expect(calibratedCard?.prob).toBeCloseTo(0.7, 8);
    expect(calibratedCard?.calibratorId).toBe(2);

    expect(missingCard?.probRaw).toBeCloseTo(0.63, 8);
    expect(missingCard?.prob).toBeCloseTo(0.63, 8);

    expect(out.stats.total).toBe(2);
    expect(out.stats.calibrated).toBe(1);
    expect(out.stats.missing).toBe(1);
  });

  test('CalibratorStore caches loaded calibrators until ttl expiry', async () => {
    const query = {
      order: jest.fn(),
      then: (resolve: (value: { data: unknown[] }) => unknown) =>
        Promise.resolve({
          data: [
            {
              id: 50,
              scope: 'team',
              market_key: 'team_shots',
              kind: 'isotonic',
              sample_size: 200,
              model: { kind: 'isotonic', blocks: [{ xMin: 0, xMax: 1, y: 0.66 }] },
            },
          ],
        }).then(resolve),
    };
    query.order.mockImplementation(() => query);

    const select = jest.fn(() => query);
    const from = jest.fn(() => ({ select }));
    const client = { from } as never;

    const store = new CalibratorStore({ ttlMs: 120_000, minSampleSize: 100 });
    const first = await store.getCalibrators(client);
    const second = await store.getCalibrators(client);

    expect(first.size).toBe(1);
    expect(second.size).toBe(1);
    expect(from).toHaveBeenCalledTimes(1);
  });

  test('CalibratorStore handles load errors by returning empty map and logging through logger', async () => {
    const query = {
      order: jest.fn(),
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.reject(new Error('db down')).then(resolve, reject),
    };
    query.order.mockImplementation(() => query);

    const client = {
      from: jest.fn(() => ({ select: jest.fn(() => query) })),
    } as never;

    const store = new CalibratorStore({ ttlMs: 60_000, minSampleSize: 100 });
    const out = await store.getCalibrators(client);

    expect(out.size).toBe(0);
    expect(logger.error).toHaveBeenCalledWith(
      '[leagues.predictions.calibratorStore] loadFromDb failed',
      expect.objectContaining({
        relation: 'prediction_calibrators',
        minSampleSize: 100,
        error: 'db down',
      }),
    );
  });
});
