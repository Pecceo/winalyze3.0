// File: src/modules/leagues/predictions/services/calibration.ts
// Description: Lightweight isotonic calibration utilities for prediction probabilities.

export type IsotonicBlock = { xMin: number; xMax: number; y: number };

export type IsotonicCalibratorModel = {
  kind: 'isotonic';
  blocks: IsotonicBlock[];
};

export type CalibratorModel =
  | IsotonicCalibratorModel
  | {
      kind: string;
      [key: string]: unknown;
    };

export type Calibrator = {
  predict: (probability: number) => number;
  toJSON: () => CalibratorModel;
};

type Point = { x: number; y: number; w: number };

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function sanitizeIsotonicBlocks(blocks: IsotonicBlock[]): IsotonicBlock[] {
  return blocks
    .map((block) => ({
      xMin: clamp(Number(block.xMin), 0, 1),
      xMax: clamp(Number(block.xMax), 0, 1),
      y: clamp(Number(block.y), 0, 1),
    }))
    .filter(
      (block) =>
        Number.isFinite(block.xMin) &&
        Number.isFinite(block.xMax) &&
        Number.isFinite(block.y) &&
        block.xMin <= block.xMax,
    )
    .sort((left, right) => left.xMin - right.xMin);
}

function buildIsotonicPredictor(model: IsotonicCalibratorModel): Calibrator['predict'] {
  const blocks = sanitizeIsotonicBlocks(model.blocks);
  return (rawProbability: number) => {
    const probability = clamp(rawProbability, 0, 1);
    if (!blocks.length) return probability;

    let low = 0;
    let high = blocks.length - 1;

    while (low <= high) {
      const mid = (low + high) >> 1;
      const block = blocks[mid];
      if (!block) break;

      if (probability < block.xMin) {
        high = mid - 1;
      } else if (probability > block.xMax) {
        low = mid + 1;
      } else {
        return clamp(block.y, 0, 1);
      }
    }

    if (high >= 0) {
      const leftBlock = blocks[high];
      if (leftBlock) return clamp(leftBlock.y, 0, 1);
    }
    const first = blocks[0];
    return first ? clamp(first.y, 0, 1) : probability;
  };
}

export function isIsotonicModel(model: unknown): model is IsotonicCalibratorModel {
  if (!model || typeof model !== 'object') return false;
  const candidate = model as { kind?: unknown; blocks?: unknown };
  if (candidate.kind !== 'isotonic') return false;
  if (!Array.isArray(candidate.blocks) || candidate.blocks.length === 0) return false;

  return candidate.blocks.every((block) => {
    if (!block || typeof block !== 'object') return false;
    const item = block as { xMin?: unknown; xMax?: unknown; y?: unknown };
    const xMin = Number(item.xMin);
    const xMax = Number(item.xMax);
    const y = Number(item.y);
    return Number.isFinite(xMin) && Number.isFinite(xMax) && Number.isFinite(y) && xMin <= xMax;
  });
}

export function identityCalibrator(): Calibrator {
  return {
    predict: (probability: number) => clamp(probability, 0, 1),
    toJSON: () => ({ kind: 'identity' }),
  };
}

export function fromModel(model: unknown): Calibrator {
  if (!isIsotonicModel(model)) return identityCalibrator();

  const normalized: IsotonicCalibratorModel = {
    kind: 'isotonic',
    blocks: sanitizeIsotonicBlocks(model.blocks),
  };
  if (!normalized.blocks.length) return identityCalibrator();

  const predict = buildIsotonicPredictor(normalized);
  return {
    predict,
    toJSON: () => normalized,
  };
}

export function fitIsotonic(xs: number[], ys: number[], weights?: number[]): Calibrator {
  if (xs.length !== ys.length || xs.length === 0) {
    throw new Error('fitIsotonic: invalid input');
  }

  const points: Point[] = xs
    .map((x, index) => ({
      x: clamp(x, 0, 1),
      y: clamp(ys[index] ?? 0, 0, 1),
      w: Math.max(1e-9, Number(weights?.[index] ?? 1)),
    }))
    .sort((left, right) => left.x - right.x);

  const pooled: Array<{ xMin: number; xMax: number; y: number; w: number }> = [];

  for (const point of points) {
    pooled.push({ xMin: point.x, xMax: point.x, y: point.y, w: point.w });

    while (pooled.length >= 2) {
      const last = pooled[pooled.length - 1];
      const prev = pooled[pooled.length - 2];
      if (!last || !prev || prev.y <= last.y) break;

      const mergedWeight = prev.w + last.w;
      const mergedY = (prev.y * prev.w + last.y * last.w) / mergedWeight;
      const merged = {
        xMin: prev.xMin,
        xMax: last.xMax,
        y: mergedY,
        w: mergedWeight,
      };
      pooled.splice(pooled.length - 2, 2, merged);
    }
  }

  const model: IsotonicCalibratorModel = {
    kind: 'isotonic',
    blocks: pooled.map((block) => ({
      xMin: block.xMin,
      xMax: block.xMax,
      y: block.y,
    })),
  };

  const predict = buildIsotonicPredictor(model);
  return {
    predict,
    toJSON: () => model,
  };
}
