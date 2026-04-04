// File: src/modules/leagues/predictions/services/selector.ts
// Description: Quality-first selector for prediction cards (dedup + contradiction guard + diversification).

import type { PredictionCard } from './engine';

export type MarketOdds = {
  oddsDecimal?: number | null;
};

type ScopeCaps = { team: number; player: number; referee: number; match: number };

export type SelectorConfig = {
  minProb: number;
  minConfidence: number;
  minScore: number;
  deltaFromBest: number;
  diversityLambda: number;
  maxSafety: number;
  softMaxByScope: ScopeCaps;
  scopePenaltyWeight: number;
  maxPicks?: number;
  maxByScope?: ScopeCaps;
  fallbackScoreFloor?: number;
  minEv?: number;
};

export type EnrichedPredictionCard = PredictionCard & {
  oddsDecimal?: number | null;
  ev?: number | null;
  edge?: number | null;
  score?: number;
  selectionScore?: number;
  familyKey?: string;
};

const DEFAULT_CONFIG: SelectorConfig = {
  minProb: 0.57,
  minConfidence: 58,
  minScore: 0.58,
  deltaFromBest: 0.16,
  diversityLambda: 0.22,
  maxSafety: 5,
  softMaxByScope: { team: 2, player: 2, referee: 1, match: 2 },
  scopePenaltyWeight: 0.2,
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function impliedProbFromDecimalOdds(oddsDecimal: number): number {
  return 1 / oddsDecimal;
}

export function expectedValuePerUnitStake(p: number, oddsDecimal: number): number {
  return p * (oddsDecimal - 1) - (1 - p);
}

function cardSimilarity(left: EnrichedPredictionCard, right: EnrichedPredictionCard): number {
  let similarity = 0;
  if (left.scope === right.scope) similarity += 0.2;
  if (left.marketKey === right.marketKey) similarity += 0.45;
  if (left.entityId === right.entityId) similarity += 0.35;
  if (left.direction === right.direction) similarity += 0.1;
  return clamp(similarity, 0, 1);
}

function makeFamilyKey(card: PredictionCard) {
  return [
    card.fixtureId,
    card.scope,
    card.marketKey,
    card.entityId,
    card.teamId ?? 'na',
    card.side ?? 'na',
  ].join('|');
}

function lineDifficulty(card: PredictionCard) {
  return card.direction === 'over' ? card.line : -card.line;
}

function baseScore(card: EnrichedPredictionCard): number {
  const probability = clamp(card.prob, 0, 1);
  const confidence = clamp(card.confidence / 100, 0, 1);
  const lowSamplePenalty = card.tags.includes('low_sample') ? 0.05 : 0;
  return clamp(0.76 * probability + 0.24 * confidence - lowSamplePenalty, 0, 1);
}

function dedupBestLine(cards: EnrichedPredictionCard[]): EnrichedPredictionCard[] {
  const bestByFamilyDirection = new Map<string, EnrichedPredictionCard>();

  for (const card of cards) {
    const key = `${card.familyKey}::${card.direction}`;
    const previous = bestByFamilyDirection.get(key);
    if (!previous) {
      bestByFamilyDirection.set(key, card);
      continue;
    }

    const previousScore = previous.score ?? 0;
    const currentScore = card.score ?? 0;
    if (currentScore > previousScore) {
      bestByFamilyDirection.set(key, card);
      continue;
    }
    if (currentScore === previousScore && lineDifficulty(card) > lineDifficulty(previous)) {
      bestByFamilyDirection.set(key, card);
    }
  }

  return [...bestByFamilyDirection.values()];
}

function removeContradictions(cards: EnrichedPredictionCard[]): EnrichedPredictionCard[] {
  const bestByFamily = new Map<string, EnrichedPredictionCard>();

  for (const card of cards) {
    const key = String(card.familyKey ?? '');
    const previous = bestByFamily.get(key);
    if (!previous || (card.score ?? -1) > (previous.score ?? -1)) {
      bestByFamily.set(key, card);
    }
  }

  return [...bestByFamily.values()];
}

function resolveConfig(config?: Partial<SelectorConfig>): SelectorConfig {
  const resolved: SelectorConfig = { ...DEFAULT_CONFIG, ...(config ?? {}) };

  if (typeof config?.fallbackScoreFloor === 'number' && config?.minScore === undefined) {
    resolved.minScore = config.fallbackScoreFloor;
  }
  if (typeof config?.maxPicks === 'number' && config?.maxSafety === undefined) {
    resolved.maxSafety = Math.max(1, Math.trunc(config.maxPicks));
  }
  if (config?.maxByScope && config?.softMaxByScope === undefined) {
    resolved.softMaxByScope = config.maxByScope;
  }

  resolved.minProb = clamp(resolved.minProb, 0, 1);
  resolved.minConfidence = clamp(resolved.minConfidence, 0, 100);
  resolved.minScore = clamp(resolved.minScore, 0, 1);
  resolved.deltaFromBest = clamp(resolved.deltaFromBest, 0, 1);
  resolved.diversityLambda = clamp(resolved.diversityLambda, 0, 1);
  resolved.scopePenaltyWeight = clamp(resolved.scopePenaltyWeight, 0, 1);
  resolved.maxSafety = Math.max(1, Math.trunc(resolved.maxSafety));

  resolved.softMaxByScope = {
    team: Math.max(1, Math.trunc(resolved.softMaxByScope.team)),
    player: Math.max(1, Math.trunc(resolved.softMaxByScope.player)),
    referee: Math.max(1, Math.trunc(resolved.softMaxByScope.referee)),
    match: Math.max(1, Math.trunc(resolved.softMaxByScope.match)),
  };

  return resolved;
}

function passesEligibility(card: EnrichedPredictionCard, config: SelectorConfig) {
  if (card.prob < config.minProb) return false;
  if (card.confidence < config.minConfidence) return false;
  if ((card.score ?? 0) < config.minScore) return false;
  return true;
}

function scopeSoftPenalty(
  scope: EnrichedPredictionCard['scope'],
  countsByScope: Record<PredictionCard['scope'], number>,
  config: SelectorConfig,
) {
  const nextCount = countsByScope[scope] + 1;
  const overflow = Math.max(0, nextCount - config.softMaxByScope[scope]);
  return overflow * config.scopePenaltyWeight;
}

function applyAdaptiveBand(cards: EnrichedPredictionCard[], deltaFromBest: number) {
  if (!cards.length) return [];
  const bestScore = cards[0]?.score ?? 0;
  return cards.filter((card) => (card.score ?? 0) >= bestScore - deltaFromBest);
}

export function selectFinalPredictions(
  cards: PredictionCard[],
  oddsByCardId?: Record<string, MarketOdds | undefined>,
  config?: Partial<SelectorConfig>,
): EnrichedPredictionCard[] {
  const effectiveConfig = resolveConfig(config);

  const enriched = cards.map((card) => {
    const odds = oddsByCardId?.[card.id]?.oddsDecimal ?? null;
    const probability = clamp(card.prob, 0, 1);
    const ev =
      odds && Number.isFinite(odds) && odds > 1
        ? expectedValuePerUnitStake(probability, odds)
        : null;
    const edge =
      odds && Number.isFinite(odds) && odds > 1
        ? probability - impliedProbFromDecimalOdds(odds)
        : null;

    const out: EnrichedPredictionCard = {
      ...card,
      prob: probability,
      oddsDecimal: odds,
      ev,
      edge,
      familyKey: makeFamilyKey(card),
    };
    out.score = baseScore(out);
    return out;
  });

  enriched.sort((left, right) => (right.score ?? 0) - (left.score ?? 0));
  const deduped = removeContradictions(dedupBestLine(enriched));
  deduped.sort((left, right) => (right.score ?? 0) - (left.score ?? 0));

  const eligible = applyAdaptiveBand(
    deduped.filter((card) => passesEligibility(card, effectiveConfig)),
    effectiveConfig.deltaFromBest,
  );
  eligible.sort((left, right) => (right.score ?? 0) - (left.score ?? 0));

  const picks: EnrichedPredictionCard[] = [];
  const countsByScope: Record<PredictionCard['scope'], number> = {
    team: 0,
    player: 0,
    referee: 0,
    match: 0,
  };

  while (picks.length < effectiveConfig.maxSafety && eligible.length > 0) {
    let bestIndex = -1;
    let bestMmr = Number.NEGATIVE_INFINITY;

    for (let index = 0; index < eligible.length; index += 1) {
      const candidate = eligible[index];
      if (!candidate) continue;

      let maxSimilarity = 0;
      for (const chosen of picks) {
        maxSimilarity = Math.max(maxSimilarity, cardSimilarity(candidate, chosen));
      }

      const mmr =
        (candidate.score ?? 0) -
        effectiveConfig.diversityLambda * maxSimilarity -
        scopeSoftPenalty(candidate.scope, countsByScope, effectiveConfig);

      if (mmr > bestMmr) {
        bestMmr = mmr;
        bestIndex = index;
      }
    }

    if (bestIndex < 0) break;
    const chosen = eligible.splice(bestIndex, 1)[0];
    if (!chosen) break;

    picks.push(
      typeof chosen.score === 'number' ? { ...chosen, selectionScore: chosen.score } : chosen,
    );
    countsByScope[chosen.scope] += 1;
  }

  return picks;
}
