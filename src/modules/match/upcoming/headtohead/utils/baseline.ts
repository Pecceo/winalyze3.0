// File: src/modules/match/upcoming/headtohead/utils/baseline.ts
// Descrizione: Frequenze attese dalla forma recente delle due squadre.
// Responsabilità: Orientare le partite di baseline e calcolare il tasso di riferimento per predicato.
// Utilizzo: Usato dal motore delle costanti per confrontare il testa a testa con la normalità.

import type { OrientedStatline, Predicate, PredicateOutcome } from '../types/constants';
import type { BaselineMatch } from '../types/domain';

import { buildStatline } from './orient';

/** Orienta una partita di baseline sul punto di vista della sua squadra di riferimento. */
export function orientBaselineMatch(source: BaselineMatch): OrientedStatline {
  // Nella baseline ogni gol appartiene alla squadra di riferimento, quindi forTeamId resta null.
  return buildStatline({
    wasHome: source.teamWasHome,
    scoreHome: source.scoreHome,
    scoreAway: source.scoreAway,
    htHome: source.htHome,
    htAway: source.htAway,
    stats: source.stats,
    goals: source.goals,
    forTeamId: null,
  });
}

const rateOf = (
  lines: OrientedStatline[],
  evaluate: ((line: OrientedStatline) => PredicateOutcome) | undefined,
): number | null => {
  if (!evaluate) return null;
  let hits = 0;
  let sample = 0;
  for (const line of lines) {
    const outcome = evaluate(line);
    if (outcome === null) continue;
    sample += 1;
    if (outcome) hits += 1;
  }
  return sample === 0 ? null : hits / sample;
};

/**
 * Tasso di riferimento del predicato.
 * Scope 'home' o 'away' usano una sola parte; 'match' media le due parti disponibili.
 */
export function baselineRate(
  predicate: Predicate,
  homeLines: OrientedStatline[],
  awayLines: OrientedStatline[],
): number | null {
  const homeRate = rateOf(homeLines, predicate.onHomeBaseline);
  const awayRate = rateOf(awayLines, predicate.onAwayBaseline);

  if (predicate.baselineScope === 'home') return homeRate;
  if (predicate.baselineScope === 'away') return awayRate;

  const parts = [homeRate, awayRate].filter((rate): rate is number => rate !== null);
  if (parts.length === 0) return null;
  return parts.reduce((acc, rate) => acc + rate, 0) / parts.length;
}
