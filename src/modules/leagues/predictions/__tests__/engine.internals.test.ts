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
      lines: [8.5, 9.5],
      overProbabilities: [0.63, 0.61],
      marketLikePolicy: { targetProb: 0.62, targetTolerance: 0.02, minLine: 8.5 },
      expected: 10,
      onMarketLikeTelemetry: (event) => {
        events.push({
          kind: event.kind,
          direction: event.direction,
          line: event.line,
        });
      },
    });

    expect(out).toEqual([{ line: 9.5, prob: 0.61, direction: 'over' }]);
    expect(events).toEqual([{ kind: 'selected', direction: 'over', line: 9.5 }]);
  });

  test('selectDirectionalLineCandidates market-like emits skipped_tolerance', () => {
    const events: Array<{ kind: string }> = [];
    const out = __engineInternals.selectDirectionalLineCandidates({
      scope: 'player',
      marketKey: 'player_saves',
      lines: [2.5],
      overProbabilities: [0.99],
      marketLikePolicy: { targetProb: 0.61, targetTolerance: 0.01, minLine: 2.5 },
      expected: 3.8,
      onMarketLikeTelemetry: (event) => {
        events.push({ kind: event.kind });
      },
    });

    expect(out).toEqual([]);
    expect(events).toEqual([{ kind: 'skipped_tolerance' }]);
  });

  test('allowed directions and market-like policy defaults come from registry', () => {
    expect(__engineInternals.getAllowedDirections('team', 'team_cards_red')).toEqual(['over']);
    expect(__engineInternals.getAllowedDirections('player', 'player_shots')).toEqual(['over']);
    expect(__engineInternals.getAllowedDirections('referee', 'ref_match_fouls')).toEqual([
      'over',
      'under',
    ]);
    expect(__engineInternals.getAllowedDirections('match', 'match_total_shots')).toEqual([
      'over',
      'under',
    ]);

    const savesPolicy = __engineInternals.resolveMarketLikePolicy('player_saves');
    expect(savesPolicy?.minLine).toBe(2.5);
    expect(savesPolicy?.targetProb).toBeGreaterThan(0.55);
  });

  test('format and numeric helpers cover edge branches', () => {
    expect(__engineInternals.formatLine(51.4, 'percent')).toBe('51%');
    expect(__engineInternals.formatLine(10, 'count')).toBe('10');
    expect(__engineInternals.formatLine(10.25, 'count')).toBe('10.3');

    expect(__engineInternals.safeNum('9' as unknown as number)).toBe(9);
    expect(__engineInternals.safeNum('x' as unknown as number, 4)).toBe(4);
    expect(__engineInternals.clamp(12, 0, 10)).toBe(10);
    expect(__engineInternals.blend(Number.NaN, Number.NaN, 0.4)).toBe(0);
    expect(__engineInternals.blend(10, Number.NaN, 0.4)).toBe(10);
    expect(__engineInternals.blend(Number.NaN, 12, 0.4)).toBe(12);
    expect(__engineInternals.blend(10, 20, 0.5)).toBe(15);
  });

  test('distributions and policy helpers support new scope semantics', () => {
    const withTrials = __engineInternals.probOverLinesPercent(62, [50, 60, 70], 10, 40);
    expect(withTrials.every((value) => value >= 0 && value <= 1)).toBe(true);

    const poissonLike = __engineInternals.probOverLinesCount(2.2, [0.5, 1.5], 1.02);
    expect(poissonLike.every((value) => value >= 0 && value <= 1)).toBe(true);

    expect(__engineInternals.getCountDispersion('ref_match_fouls')).toBeGreaterThan(1);
    expect(__engineInternals.getCountDispersion('player_xg')).toBeGreaterThan(1.5);
    expect(__engineInternals.getMinSampleMatches('match', 'match_total_shots', 'count')).toBe(4);
    expect(__engineInternals.getMinSampleMatches('referee', 'ref_match_fouls', 'count')).toBe(5);

    expect(__engineInternals.getMinExpectedMinutesForMarket('player_passes')).toBeGreaterThan(40);
    expect(__engineInternals.getMinExpectedMinutesForMarket('player_saves')).toBe(60);
    expect(__engineInternals.normalCdf(0)).toBeCloseTo(0.5, 2);
    expect(__engineInternals.erf(0)).toBeCloseTo(0, 5);
  });
});
