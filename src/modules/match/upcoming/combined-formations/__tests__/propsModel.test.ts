// File: src/modules/match/upcoming/combined-formations/__tests__/propsModel.test.ts
// Descrizione: Test del modello player-props (shrinkage, Poisson, moltiplicatori, angles).
// Responsabilità: Verificare proprietà matematiche note e i bound del modello.

import {
  POSITION_PRIORS,
  REFEREE_BOUNDS_CARDS,
  REFEREE_BOUNDS_FOULS,
  buildAngles,
  computePlayerMetricProps,
  expectedMinutes,
  hitRate,
  matchupMultiplier,
  metricValue,
  poissonTailP,
  positionGroup,
  refereeMultiplier,
  shrunkCardRate,
  shrunkRatePer90,
  type AngleCandidate,
  type RecentMatchLine,
} from '../utils/propsModel';

const line = (over: Partial<RecentMatchLine> = {}): RecentMatchLine => ({
  minutes_played: 90,
  fouls: 1,
  fouls_drawn: 1,
  tackles: 2,
  yellow_cards: 0,
  red_cards: 0,
  ...over,
});

describe('positionGroup', () => {
  it('maps Sportmonks position ids', () => {
    expect(positionGroup(24)).toBe('GK');
    expect(positionGroup(25)).toBe('DEF');
    expect(positionGroup(26)).toBe('MID');
    expect(positionGroup(27)).toBe('FWD');
  });
  it('falls back to formation row, then MID', () => {
    expect(positionGroup(null, 1)).toBe('GK');
    expect(positionGroup(null, 2)).toBe('DEF');
    expect(positionGroup(null, 5)).toBe('FWD');
    expect(positionGroup(null, 3)).toBe('MID');
    expect(positionGroup(null, null)).toBe('MID');
  });
});

describe('shrunkRatePer90', () => {
  it('returns the prior with no data', () => {
    expect(shrunkRatePer90(0, 0, 1.2)).toBeCloseTo(1.2, 5);
  });
  it('converges toward the observed rate with many minutes', () => {
    // 30 falli in 1800' = 1.5/90; prior 1.0 -> shrunk tra i due, vicino a 1.5
    const shrunk = shrunkRatePer90(30, 1800, 1.0);
    expect(shrunk).toBeGreaterThan(1.0);
    expect(shrunk).toBeLessThan(1.5);
    expect(shrunk).toBeCloseTo((30 + 5) / (20 + 5), 5);
  });
});

describe('shrunkCardRate', () => {
  it('shrinks toward prior per match', () => {
    // 4 gialli in 10 partite, prior 0.16 -> (4+5*0.16)/(15) = 0.32
    expect(shrunkCardRate(4, 10, 0.16)).toBeCloseTo(0.32, 5);
  });
});

describe('expectedMinutes', () => {
  it('averages last 5 and clamps to [30, 90]', () => {
    const rows = [90, 85, 90, 60, 90, 20].map((m) => line({ minutes_played: m }));
    expect(expectedMinutes(rows)).toBe(83);
    expect(expectedMinutes([line({ minutes_played: 10 })])).toBe(30);
    expect(expectedMinutes([])).toBe(75);
  });
});

describe('matchupMultiplier', () => {
  it('is 1 with no opponents and clamps to ±15%', () => {
    expect(matchupMultiplier([], 1.2)).toBe(1);
    expect(matchupMultiplier([10, 10, 10, 10], 1.0)).toBe(1.15);
    expect(matchupMultiplier([0, 0, 0, 0], 1.0)).toBe(0.85);
  });
  it('dampens with low confidence (few opponents)', () => {
    // 1 solo avversario a 2x prior: conf 0.3 -> 1 + 1*0.5*0.3 = 1.15 -> clamp 1.15
    // usiamo un caso non estremo: 1 avversario a 1.4x -> 1 + 0.4*0.5*0.3 = 1.06
    expect(matchupMultiplier([1.4], 1.0)).toBeCloseTo(1.06, 5);
  });
});

describe('refereeMultiplier', () => {
  it('clamps within bounds and defaults to 1 on missing data', () => {
    expect(refereeMultiplier(6, 4, REFEREE_BOUNDS_CARDS)).toBe(1.25);
    expect(refereeMultiplier(2, 4, REFEREE_BOUNDS_CARDS)).toBe(0.8);
    expect(refereeMultiplier(26, 24, REFEREE_BOUNDS_FOULS)).toBeCloseTo(26 / 24, 5);
    expect(refereeMultiplier(null, 4, REFEREE_BOUNDS_FOULS)).toBe(1);
    expect(refereeMultiplier(4, 0, REFEREE_BOUNDS_FOULS)).toBe(1);
  });
});

describe('poissonTailP', () => {
  it('matches known Poisson values', () => {
    // λ=1: P(X>=1) = 1 - e^-1 = 0.6321; P(X>=2) = 1 - e^-1*(1+1) = 0.2642
    expect(poissonTailP(1, 1)).toBeCloseTo(0.6321, 3);
    expect(poissonTailP(1, 2)).toBeCloseTo(0.2642, 3);
    // λ=2: P(X>=3) = 1 - e^-2*(1+2+2) = 0.3233
    expect(poissonTailP(2, 3)).toBeCloseTo(0.3233, 3);
    expect(poissonTailP(0, 1)).toBe(0);
    expect(poissonTailP(1.5, 0)).toBe(1);
  });
});

describe('hitRate & metricValue', () => {
  it('counts hits over the last N', () => {
    expect(hitRate([2, 0, 3, 1, 2], 2)).toEqual({ hits: 3, total: 5 });
    expect(hitRate([2, 2, 2], 2, 2)).toEqual({ hits: 2, total: 2 });
  });
  it('maps metric to the right field', () => {
    const row = line({ fouls: 3, fouls_drawn: 2, tackles: 4, yellow_cards: 1, red_cards: 1 });
    expect(metricValue(row, 'FALLI_FATTI')).toBe(3);
    expect(metricValue(row, 'FALLI_SUBITI')).toBe(2);
    expect(metricValue(row, 'CONTRASTI')).toBe(4);
    expect(metricValue(row, 'CARTELLINO')).toBe(2);
  });
});

describe('computePlayerMetricProps', () => {
  const tenMatches = Array.from({ length: 10 }, (_, i) =>
    line({ fouls: i % 2 === 0 ? 2 : 1, yellow_cards: i < 2 ? 1 : 0 }),
  );

  it('computes fouls lambda, probabilities and hit rates', () => {
    const out = computePlayerMetricProps('FALLI_FATTI', {
      rows: tenMatches,
      positionId: 26,
      formationRow: 3,
      zoneOpponentPressure90: [],
      zoneOpponentPrior90: POSITION_PRIORS.MID.drawn90,
      referee: null,
    });
    // 15 falli in 900' -> raw 1.5/90; shrunk verso prior MID 1.288
    expect(out.per90).toBeGreaterThan(1.288);
    expect(out.per90).toBeLessThan(1.5);
    expect(out.expMinutes).toBe(90);
    expect(out.lambdaMatch).toBeCloseTo(out.per90, 5);
    expect(out.p1plus).toBeGreaterThan(out.p2plus);
    expect(out.p2plus).toBeGreaterThan(out.p3plus);
    expect(out.hit2plus).toEqual({ hits: 5, total: 10 });
    expect(out.sparkline).toHaveLength(10);
    expect(out.sampleMatches).toBe(10);
  });

  it('applies referee and matchup multipliers to fouls but not tackles', () => {
    const referee = { foulsMultiplier: 1.1, cardsMultiplier: 1.25 };
    const base = computePlayerMetricProps('FALLI_FATTI', {
      rows: tenMatches,
      positionId: 26,
      zoneOpponentPressure90: [],
      zoneOpponentPrior90: 1,
      referee: null,
    });
    const withRef = computePlayerMetricProps('FALLI_FATTI', {
      rows: tenMatches,
      positionId: 26,
      zoneOpponentPressure90: [],
      zoneOpponentPrior90: 1,
      referee,
    });
    expect(withRef.lambdaMatch).toBeCloseTo(base.lambdaMatch * 1.1, 5);

    const tackles = computePlayerMetricProps('CONTRASTI', {
      rows: tenMatches,
      positionId: 26,
      zoneOpponentPressure90: [],
      zoneOpponentPrior90: 1,
      referee,
    });
    const tacklesBase = computePlayerMetricProps('CONTRASTI', {
      rows: tenMatches,
      positionId: 26,
      zoneOpponentPressure90: [],
      zoneOpponentPrior90: 1,
      referee: null,
    });
    expect(tackles.lambdaMatch).toBeCloseTo(tacklesBase.lambdaMatch, 5);
  });

  it('computes card probability per match with bounds', () => {
    const out = computePlayerMetricProps('CARTELLINO', {
      rows: tenMatches,
      positionId: 26,
      zoneOpponentPressure90: [],
      zoneOpponentPrior90: 1,
      referee: { foulsMultiplier: 1, cardsMultiplier: 1.25 },
    });
    // 2 gialli in 10 partite, prior 0.159 -> base (2+0.795)/15 = 0.1863; *1.25 = 0.2329
    expect(out.pCard).toBeCloseTo(0.2329, 3);
    expect(out.p1plus).toBe(out.pCard);
    expect(out.hitCard).toEqual({ hits: 2, total: 10 });
  });
});

describe('buildAngles', () => {
  const props = (over: Partial<ReturnType<typeof computePlayerMetricProps>> = {}) => ({
    lambdaMatch: 1.5,
    per90: 1.6,
    expMinutes: 90,
    p1plus: 0.7,
    p2plus: 0.45,
    p3plus: 0.2,
    pCard: 0.25,
    hit2plus: { hits: 6, total: 10 },
    hitCard: { hits: 2, total: 10 },
    sparkline: [],
    matchupMultiplier: 1.05,
    sampleMatches: 10,
    ...over,
  });

  const candidate = (id: string, over: Partial<AngleCandidate> = {}): AngleCandidate => ({
    playerId: id,
    playerName: `P${id}`,
    side: 'home',
    foulsProps: props(),
    topOpponent: { id: `opp-${id}`, name: `O${id}`, pressure90: 2.0 },
    refereeYellowsPerMatch: 5,
    isRefereeStrict: true,
    ...over,
  });

  it('ranks by probability and caps per kind', () => {
    const candidates = [
      candidate('a', { foulsProps: props({ pCard: 0.2, p2plus: 0.4 }) }),
      candidate('b', { foulsProps: props({ pCard: 0.35, p2plus: 0.5 }) }),
      candidate('c', { foulsProps: props({ pCard: 0.28, p2plus: 0.45 }) }),
      candidate('d', { foulsProps: props({ pCard: 0.22, p2plus: 0.36 }) }),
    ];
    const angles = buildAngles(candidates, 3);
    const cards = angles.filter((a) => a.kind === 'card');
    expect(cards).toHaveLength(3);
    expect(cards[0].playerId).toBe('b');
    expect(cards.map((a) => a.playerId)).not.toContain('a');
  });

  it('skips below-threshold candidates and dedups mirror zones', () => {
    const low = candidate('low', {
      foulsProps: props({ pCard: 0.1, p2plus: 0.2, lambdaMatch: 0.8 }),
      topOpponent: null,
    });
    const zoneA = candidate('x', {
      topOpponent: { id: 'y', name: 'Y', pressure90: 2.2 },
    });
    const zoneB = candidate('y', {
      side: 'away',
      topOpponent: { id: 'x', name: 'X', pressure90: 2.4 },
    });
    const angles = buildAngles([low, zoneA, zoneB]);
    expect(angles.some((a) => a.playerId === 'low')).toBe(false);
    const zones = angles.filter((a) => a.kind === 'hot_zone');
    expect(zones).toHaveLength(1);
  });

  it('includes referee reason only when strict', () => {
    const strict = candidate('s');
    const angles = buildAngles([strict]);
    const card = angles.find((a) => a.kind === 'card');
    expect(card?.reasons.some((r) => r.kind === 'referee')).toBe(true);

    const lenient = candidate('l', { isRefereeStrict: false });
    const anglesLenient = buildAngles([lenient]);
    const cardLenient = anglesLenient.find((a) => a.kind === 'card');
    expect(cardLenient?.reasons.some((r) => r.kind === 'referee')).toBe(false);
  });
});
