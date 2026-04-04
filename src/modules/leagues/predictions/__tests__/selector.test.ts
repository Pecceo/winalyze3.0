import type { PredictionCard } from '../services/engine';
import { selectFinalPredictions } from '../services/selector';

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
    ...(typeof partial.probRaw === 'number' ? { probRaw: partial.probRaw } : {}),
    ...(typeof partial.calibratorId === 'number' ? { calibratorId: partial.calibratorId } : {}),
    ...(typeof partial.selectionScore === 'number'
      ? { selectionScore: partial.selectionScore }
      : {}),
    ...(partial.settledOutcome ? { settledOutcome: partial.settledOutcome } : {}),
    ...(typeof partial.settledValue === 'number' ? { settledValue: partial.settledValue } : {}),
  };
}

describe('predictions selector (quality-first)', () => {
  test('returns at most the quality-first safety cap by default', () => {
    const cards = Array.from({ length: 40 }).map((_, index) =>
      mkCard({
        id: `card-${index}`,
        entityId: 1000 + index,
        prob: 0.72,
        confidence: 82,
      }),
    );

    const out = selectFinalPredictions(cards);
    expect(out.length).toBeLessThanOrEqual(5);
  });

  test('removes contradictions on the same family', () => {
    const over = mkCard({
      id: 'over',
      scope: 'team',
      marketKey: 'team_shots_on_target',
      entityId: 10,
      teamId: 10,
      side: 'home',
      direction: 'over',
      prob: 0.64,
      confidence: 72,
    });
    const under = mkCard({
      id: 'under',
      scope: 'team',
      marketKey: 'team_shots_on_target',
      entityId: 10,
      teamId: 10,
      side: 'home',
      direction: 'under',
      prob: 0.62,
      confidence: 70,
    });

    const out = selectFinalPredictions([over, under], undefined, {
      minProb: 0.55,
      minConfidence: 0,
      minScore: 0,
    });

    expect(out.length).toBe(1);
    expect(out[0]?.id).toBe('over');
  });

  test('keeps only the hardest best line for same family and direction', () => {
    const easyLine = mkCard({
      id: 'easy',
      scope: 'team',
      marketKey: 'team_corners',
      entityId: 20,
      teamId: 20,
      side: 'away',
      direction: 'over',
      line: 4.5,
      prob: 0.63,
      confidence: 70,
    });
    const hardLine = mkCard({
      id: 'hard',
      scope: 'team',
      marketKey: 'team_corners',
      entityId: 20,
      teamId: 20,
      side: 'away',
      direction: 'over',
      line: 5.5,
      prob: 0.63,
      confidence: 70,
    });

    const out = selectFinalPredictions([easyLine, hardLine], undefined, {
      minProb: 0.55,
      minConfidence: 0,
      minScore: 0,
    });

    expect(out.some((item) => item.id === 'hard')).toBe(true);
    expect(out.some((item) => item.id === 'easy')).toBe(false);
  });

  test('quality-first can still return zero picks when signals are weak', () => {
    const weakCards = Array.from({ length: 12 }).map((_, index) =>
      mkCard({
        id: `weak-${index}`,
        prob: 0.53,
        confidence: 54,
      }),
    );

    const out = selectFinalPredictions(weakCards);
    expect(out.length).toBe(0);
  });

  test('scope soft penalties prevent team monopoly and preserve variety', () => {
    const teamCards = Array.from({ length: 20 }).map((_, index) =>
      mkCard({
        id: `t-${index}`,
        scope: 'team',
        marketKey: 'team_shots',
        entityId: 100 + index,
        teamId: 100 + index,
        side: index % 2 === 0 ? 'home' : 'away',
        prob: 0.71,
        confidence: 80,
      }),
    );
    const playerCards = Array.from({ length: 8 }).map((_, index) =>
      mkCard({
        id: `p-${index}`,
        scope: 'player',
        marketKey: 'player_shots',
        entityId: 300 + index,
        teamId: 900 + (index % 2),
        prob: 0.7,
        confidence: 79,
      }),
    );
    const matchCards = Array.from({ length: 4 }).map((_, index) =>
      mkCard({
        id: `m-${index}`,
        scope: 'match',
        marketKey: 'match_total_shots',
        entityId: 1,
        prob: 0.68,
        confidence: 78,
      }),
    );

    const out = selectFinalPredictions([...teamCards, ...playerCards, ...matchCards], undefined, {
      minProb: 0.55,
      minConfidence: 0,
      minScore: 0,
      deltaFromBest: 0.3,
      maxSafety: 5,
      softMaxByScope: { team: 1, player: 2, referee: 1, match: 2 },
      scopePenaltyWeight: 0.45,
    });

    expect(out.length).toBeLessThanOrEqual(5);
    expect(out.filter((item) => item.scope === 'player').length).toBeGreaterThan(0);
    expect(out.filter((item) => item.scope === 'match').length).toBeGreaterThan(0);
  });
});
