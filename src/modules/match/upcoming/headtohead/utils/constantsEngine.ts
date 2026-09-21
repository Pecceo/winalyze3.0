// File: src/modules/match/upcoming/headtohead/utils/constantsEngine.ts
// Descrizione: Motore che decide quali andamenti ricorrenti meritano di essere mostrati.
// Responsabilità: Pesare le sfide, confrontare con la baseline, applicare le soglie e ordinare.
// Utilizzo: Chiamato dalle views tramite l'hook di orchestrazione. Funzione pura, testabile da sola.

import { THRESHOLDS } from '../constants/thresholds';
import type {
  ConstantFamily,
  ConstantLabel,
  ConstantsResult,
  EvaluatedCandidate,
  OrientedStatline,
} from '../types/constants';
import type { HeadToHeadModel } from '../types/domain';

import { baselineRate, orientBaselineMatch } from './baseline';
import { continuityWeight } from './continuity';
import { orientMeeting } from './orient';
import { predicatesFor } from './predicates';

const labelFor = (sample: number, delta: number): ConstantLabel =>
  sample >= THRESHOLDS.clearSignalMinMeetings && Math.abs(delta) >= THRESHOLDS.clearSignalMinDelta
    ? 'clearSignal'
    : 'unconfirmed';

/**
 * Il lato di dominanza deve concordare con il segno dello scarto: una frequenza alta è ammessa
 * solo quando accade più del normale (scarto positivo), una frequenza bassa solo quando accade
 * meno del normale (scarto negativo). Altrimenti il pattern racconterebbe una direzione e il suo
 * contrario nella stessa frase.
 */
const sideAndSignAgree = (rate: number, delta: number): boolean =>
  (rate >= THRESHOLDS.dominanceHigh && delta >= THRESHOLDS.minDelta) ||
  (rate <= THRESHOLDS.dominanceLow && delta <= -THRESHOLDS.minDelta);

export function computeConstants(model: HeadToHeadModel, family: ConstantFamily): ConstantsResult {
  const predicates = predicatesFor(family);

  if (model.meetings.length < THRESHOLDS.minMeetings) {
    return {
      constants: [],
      admittedCount: 0,
      checkedCount: predicates.length,
      suppressed: true,
    };
  }

  const oriented = model.meetings.map((meeting) => orientMeeting(meeting, model.orientation));
  const homeLines: OrientedStatline[] = model.homeBaseline.map(orientBaselineMatch);
  const awayLines: OrientedStatline[] = model.awayBaseline.map(orientBaselineMatch);

  const evaluated: EvaluatedCandidate[] = [];

  for (const predicate of predicates) {
    let hits = 0;
    let sample = 0;
    let weightedHits = 0;
    let weightTotal = 0;

    for (const line of oriented) {
      const outcome = predicate.onMeeting(line);
      if (outcome === null) continue;
      const weight = continuityWeight(line.continuity);
      sample += 1;
      weightTotal += weight;
      if (outcome) {
        hits += 1;
        weightedHits += weight;
      }
    }

    if (sample < THRESHOLDS.minMeetings || weightTotal === 0) continue;

    const weightedRate = weightedHits / weightTotal;
    const base = baselineRate(predicate, homeLines, awayLines);
    const delta = base === null ? null : weightedRate - base;
    const admitted = delta !== null && sideAndSignAgree(weightedRate, delta);

    evaluated.push({
      predicateId: predicate.id,
      labelKey: predicate.labelKey,
      family: predicate.family,
      sample,
      hits,
      weightedRate,
      baselineRate: base,
      delta,
      admitted,
      label: admitted && delta !== null ? labelFor(sample, delta) : null,
    });
  }

  const admittedCandidates = evaluated
    .filter((candidate) => candidate.admitted)
    .sort((a, b) => Math.abs(b.delta ?? 0) - Math.abs(a.delta ?? 0));

  return {
    constants: admittedCandidates.slice(0, THRESHOLDS.displayCap),
    admittedCount: admittedCandidates.length,
    checkedCount: predicates.length,
    suppressed: false,
  };
}
