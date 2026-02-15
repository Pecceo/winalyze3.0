// File: src/modules/leagues/predictions/services/queries.settlement.ts
// Description: Settlement helpers for predictions (push-aware outcome resolution).

import type { PredictionDirection } from './engine';

export const SETTLEMENT_EPSILON = 1e-9;

function asFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function resolveSettlementOutcome(params: {
  direction: PredictionDirection;
  line: number;
  actual: number | null;
  epsilon?: number;
}): { outcome: 'win' | 'loss' | 'void'; settledValue?: number } {
  const epsilon = Math.max(0, Number(params.epsilon ?? SETTLEMENT_EPSILON));
  const line = asFiniteNumber(params.line);
  const actual = asFiniteNumber(params.actual);

  if (line === null || actual === null) {
    return { outcome: 'void' };
  }

  if (Math.abs(actual - line) <= epsilon) {
    return { outcome: 'void', settledValue: actual };
  }

  const won = params.direction === 'over' ? actual > line : actual < line;
  return {
    outcome: won ? 'win' : 'loss',
    settledValue: actual,
  };
}
