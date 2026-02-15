import { __engineInternals } from '../services/engine';

describe('engine internals', () => {
  test('selectDirectionalLineCandidates market-like tie-break prefers harder over line', () => {
    const events: Array<{
      kind: string;
      direction?: string | undefined;
      line?: number | undefined;
    }> = [];
    const out = __engineInternals.selectDirectionalLineCandidates({
      scope: 'team',
      marketKey: 'team_shots',
      lines: [1.5, 2.5],
      overProbabilities: [0.55, 0.45],
      marketLikePolicy: { targetProb: 0.5, targetTolerance: 0.1, minLine: 0.5 },
      expected: 2,
      onMarketLikeTelemetry: (event) => {
        events.push({
          kind: event.kind,
          direction: event.direction,
          line: event.line,
        });
      },
    });

    expect(out).toEqual([{ line: 2.5, prob: 0.45, direction: 'over' }]);
    expect(events).toEqual([{ kind: 'selected', direction: 'over', line: 2.5 }]);
  });

  test('selectDirectionalLineCandidates market-like emits skipped_tolerance', () => {
    const events: Array<{ kind: string }> = [];
    const out = __engineInternals.selectDirectionalLineCandidates({
      scope: 'player',
      marketKey: 'player_saves',
      lines: [2.5],
      overProbabilities: [0.99],
      marketLikePolicy: { targetProb: 0.5, targetTolerance: 0.01, minLine: 0.5 },
      expected: 0.2,
      onMarketLikeTelemetry: (event) => {
        events.push({ kind: event.kind });
      },
    });

    expect(out).toEqual([]);
    expect(events).toEqual([{ kind: 'skipped_tolerance' }]);
  });

  test('selectDirectionalLineCandidates supports non market-like branch and over tie preference', () => {
    const out = __engineInternals.selectDirectionalLineCandidates({
      scope: 'team',
      marketKey: 'team_shots',
      lines: [1.5, 2.5, 3.5],
      overProbabilities: [0.55, 0.6, 0.6],
    });

    expect(out).toEqual([{ line: 3.5, prob: 0.6, direction: 'over' }]);

    const tie = __engineInternals.selectDirectionalLineCandidates({
      scope: 'team',
      marketKey: 'team_shots',
      lines: [1.5],
      overProbabilities: [0.5],
    });

    expect(tie).toEqual([{ line: 1.5, prob: 0.5, direction: 'over' }]);
  });

  test('allowed directions and market-like policy defaults', () => {
    expect(__engineInternals.getAllowedDirections('team', 'team_cards_red')).toEqual(['over']);
    expect(__engineInternals.getAllowedDirections('player', 'player_shots')).toEqual(['over']);
    expect(__engineInternals.getAllowedDirections('referee', 'match_total_shots')).toEqual([
      'over',
      'under',
    ]);

    const policy = __engineInternals.resolveMarketLikePolicy('player_fouls_committed');
    expect(policy.targetProb).toBe(0.55);
    expect(policy.targetTolerance).toBe(0.12);
    expect(policy.minLine).toBe(1.5);
  });

  test('format and numeric helpers cover edge branches', () => {
    expect(__engineInternals.formatLine(51.4, 'percent')).toBe('51%');
    expect(__engineInternals.formatLine(10, 'count')).toBe('10');
    expect(__engineInternals.formatLine(10.25, 'count')).toBe('10.3');
    expect(__engineInternals.formatLine(7, 'count')).toBe('7');
    expect(__engineInternals.formatLine(7.5, 'count')).toBe('7.5');
    expect(__engineInternals.formatLine(7.25, 'count')).toBe('7.25');

    expect(__engineInternals.safeNum('9' as unknown as number)).toBe(9);
    expect(__engineInternals.safeNum('x' as unknown as number, 4)).toBe(4);
    expect(__engineInternals.clamp(12, 0, 10)).toBe(10);
    expect(__engineInternals.blend(Number.NaN, Number.NaN, 0.4)).toBe(0);
    expect(__engineInternals.blend(10, Number.NaN, 0.4)).toBe(10);
    expect(__engineInternals.blend(Number.NaN, 12, 0.4)).toBe(12);
    expect(__engineInternals.blend(10, 20, 0.5)).toBe(15);

    const conf = __engineInternals.computeConfidence({
      hasPrior: true,
      hasRecent: true,
      probability: 0.7,
      sampleMatches: 12,
      hasRefFactor: true,
      refFactorWeight: 2,
      expectedMinutes: 95,
      confidenceWeight: 0.5,
    });
    expect(conf).toBeGreaterThanOrEqual(30);
    expect(conf).toBeLessThanOrEqual(96);
  });

  test('probOverLinesPercent supports beta-binomial and gaussian fallback', () => {
    const withTrials = __engineInternals.probOverLinesPercent(62, [50, 60, 70], 10, 40);
    expect(withTrials).toHaveLength(3);
    expect(withTrials.every((value) => value >= 0 && value <= 1)).toBe(true);

    const withoutTrials = __engineInternals.probOverLinesPercent(62, [50, 60, 70], 4);
    expect(withoutTrials).toHaveLength(3);
    expect(withoutTrials.every((value) => value >= 0 && value <= 1)).toBe(true);
  });

  test('beta-binomial helpers cover exact and approximation branches', () => {
    const params = __engineInternals.betaParamsFromModelSigma(0.62, 8);
    expect(params).not.toBeNull();

    const exact = __engineInternals.betaBinomialCdfBatch([-1, 0, 1, 5, 8], 8, 2.2, 3.1);
    expect(exact.get(-1)).toBe(0);
    expect(exact.get(8)).toBe(1);

    const approx = __engineInternals.betaBinomialCdfBatch([650], 900, 2.2, 3.1);
    expect((approx.get(650) ?? 0) >= 0).toBe(true);

    const fallback = __engineInternals.approximateBetaBinomialCdfMap([0, 1, 2], 2, -1, 1);
    expect(fallback.get(2)).toBe(1);
  });

  test('count distributions cover poisson and negative-binomial branches', () => {
    expect(__engineInternals.probOverLinesCount(0, [0.5, 1.5])).toEqual([0, 0]);

    const poissonLike = __engineInternals.probOverLinesCount(2.2, [0.5, 1.5], 1.02);
    expect(poissonLike.every((value) => value >= 0 && value <= 1)).toBe(true);

    const nbLike = __engineInternals.probOverLinesCount(7.8, [4.5, 5.5], 1.9);
    expect(nbLike.every((value) => value >= 0 && value <= 1)).toBe(true);

    const nbNoMean = __engineInternals.negativeBinomialCdfBatch([-1, 0, 1], 0, 2);
    expect(nbNoMean.get(-1)).toBe(0);
    expect(nbNoMean.get(1)).toBe(1);

    const nbApprox = __engineInternals.negativeBinomialCdfBatch([700], 12, 2.5);
    expect((nbApprox.get(700) ?? 0) >= 0).toBe(true);

    const nbTinySize = __engineInternals.negativeBinomialCdfBatch([1], 0.01, 2.5);
    expect((nbTinySize.get(1) ?? 0) >= 0).toBe(true);

    const poissonZero = __engineInternals.poissonCdfBatch([-1, 0, 2], 0);
    expect(poissonZero.get(-1)).toBe(0);
    expect(poissonZero.get(2)).toBe(1);

    const poissonApprox = __engineInternals.poissonCdfBatch([700], 25);
    expect((poissonApprox.get(700) ?? 0) >= 0).toBe(true);
  });

  test('discrete approximation and classifier helpers', () => {
    expect(__engineInternals.approximateDiscreteCdf(-1, 3, 2)).toBe(0);
    expect(__engineInternals.approximateDiscreteCdf(3, Number.NaN, 2)).toBe(0);
    expect(__engineInternals.approximateDiscreteCdf(2, 3, 0)).toBe(0);
    expect(__engineInternals.approximateDiscreteCdf(4, 3, 0)).toBe(1);

    const map = __engineInternals.approximateDiscreteCdfMap([0, 1, 2], 1.3, 0.5);
    expect((map.get(1) ?? 0) >= 0).toBe(true);

    expect(__engineInternals.sortedUniqueIntegers([2, 1, 2, 1.9, Number.NaN])).toEqual([1, 2]);

    expect(__engineInternals.getCountDispersion('team_shots')).toBe(1.2);
    expect(__engineInternals.getCountDispersion('player_saves')).toBe(1.9);
    expect(__engineInternals.getCountDispersion('unknown_market' as never)).toBe(1.2);

    expect(__engineInternals.getMinSampleMatches('referee', 'match_total_shots', 'count')).toBe(4);
    expect(__engineInternals.getMinSampleMatches('team', 'team_possession_pct', 'percent')).toBe(4);
    expect(__engineInternals.getMinSampleMatches('team', 'team_cards_red', 'count')).toBe(5);

    expect(__engineInternals.getMinExpectedMinutesForMarket('player_passes')).toBe(40);
    expect(__engineInternals.getMinExpectedMinutesForMarket('player_yellow_card')).toBe(30);
    expect(__engineInternals.getMinExpectedMinutesForMarket('player_saves')).toBe(55);
    expect(__engineInternals.getMinExpectedMinutesForMarket('player_shots')).toBe(25);

    expect(__engineInternals.normalCdf(0)).toBeCloseTo(0.5, 2);
    expect(__engineInternals.erf(0)).toBeCloseTo(0, 5);
  });
});
