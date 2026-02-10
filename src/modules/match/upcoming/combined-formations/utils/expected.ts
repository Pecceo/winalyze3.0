// File: src/modules/match/upcoming/combined-formations/utils/expected.ts
// Calcolo valore atteso con pesi dinamici (giocatore + contesto avversari vicini)

import type { StatType } from '../types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stdDev(values: number[], baseMean: number): number {
  if (values.length < 2) return 0;
  const variance = values.reduce((sum, value) => sum + (value - baseMean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function trimValues(values: number[]): number[] {
  if (values.length <= 4) return values;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.slice(1, -1);
}

function baseContextWeight(statType: StatType): number {
  if (statType === 'FALLI_SUBITI') return 0.42;
  if (statType === 'CONTRASTI') return 0.35;
  return 0.38;
}

export type ExpectedValueResult = {
  expected: number;
  nearbyMean: number;
  confidence: number;
  contextWeight: number;
};

export function computeExpectedValue(
  playerValue: number,
  nearbyValues: number[],
  statType: StatType,
): ExpectedValueResult {
  if (!nearbyValues.length) {
    return {
      expected: playerValue,
      nearbyMean: playerValue,
      confidence: 0.4,
      contextWeight: 0,
    };
  }

  const trimmedValues = trimValues(nearbyValues);
  const nearbyMean = mean(trimmedValues);
  const rawStd = stdDev(trimmedValues, nearbyMean);
  const coefficientOfVariation = nearbyMean > 0 ? rawStd / nearbyMean : 1;

  const sampleReliability = clamp(nearbyValues.length / 6, 0.45, 1);
  const stability = clamp(1 - coefficientOfVariation, 0.35, 1);

  const weight = baseContextWeight(statType) * sampleReliability * stability;
  const contextWeight = clamp(weight, 0.12, 0.55);

  const blended = playerValue * (1 - contextWeight) + nearbyMean * contextWeight;

  const pressureRatio = (nearbyMean - playerValue) / Math.max(Math.abs(playerValue), 0.6);
  const pressureAdjustment = clamp(pressureRatio, -0.3, 0.3) * 0.18;
  const expected = Math.max(0, blended * (1 + pressureAdjustment));

  return {
    expected,
    nearbyMean,
    confidence: clamp(sampleReliability * stability, 0.2, 1),
    contextWeight,
  };
}
