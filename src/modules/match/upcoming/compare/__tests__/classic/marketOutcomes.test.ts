import { describe, expect, it } from '@jest/globals';

import {
  buildPrimaryMarketOutcomes,
  buildUoTeamProbabilities,
} from '../../views/classic/marketOutcomes';

describe('marketOutcomes', () => {
  it('builds one_x_two outcomes correctly', () => {
    const outcomes = buildPrimaryMarketOutcomes({
      selectedMarket: 'one_x_two',
      modelMatrix: [
        [0.2, 0.3],
        [0.1, 0.4],
      ],
      activeUoMatrix: null,
      matchLine: 0.5,
      multigolLine: '1-3',
      homeTeamName: 'Home',
      awayTeamName: 'Away',
    });

    expect(outcomes.map((item) => item.id)).toEqual(['1', 'x', '2']);
    expect(outcomes[0]?.probability).toBeCloseTo(0.1, 6);
    expect(outcomes[1]?.probability).toBeCloseTo(0.6, 6);
    expect(outcomes[2]?.probability).toBeCloseTo(0.3, 6);
  });

  it('builds double chance outcomes correctly', () => {
    const outcomes = buildPrimaryMarketOutcomes({
      selectedMarket: 'double_chance',
      modelMatrix: [
        [0.2, 0.3],
        [0.1, 0.4],
      ],
      activeUoMatrix: null,
      matchLine: 0.5,
      multigolLine: '1-3',
      homeTeamName: 'Home',
      awayTeamName: 'Away',
    });

    expect(outcomes.map((item) => item.id)).toEqual(['1x', '12', 'x2']);
    expect(outcomes[0]?.probability).toBeCloseTo(0.7, 6);
    expect(outcomes[1]?.probability).toBeCloseTo(0.4, 6);
    expect(outcomes[2]?.probability).toBeCloseTo(0.9, 6);
  });

  it('uses activeUoMatrix for uo_match outcomes', () => {
    const outcomes = buildPrimaryMarketOutcomes({
      selectedMarket: 'uo_match',
      modelMatrix: [
        [0, 1],
        [0, 0],
      ],
      activeUoMatrix: [
        [1, 0],
        [0, 0],
      ],
      matchLine: 0.5,
      multigolLine: '1-3',
      homeTeamName: 'Home',
      awayTeamName: 'Away',
    });

    const over = outcomes.find((item) => item.id === 'uo-match-over-0.5');
    const under = outcomes.find((item) => item.id === 'uo-match-under-0.5');

    expect(over?.probability).toBeCloseTo(0, 6);
    expect(under?.probability).toBeCloseTo(1, 6);
  });

  it('builds multigol_team outcomes with team labels', () => {
    const outcomes = buildPrimaryMarketOutcomes({
      selectedMarket: 'multigol_team',
      modelMatrix: [
        [0.5, 0.3],
        [0.1, 0.1],
      ],
      activeUoMatrix: null,
      matchLine: 0.5,
      multigolLine: '1-3',
      homeTeamName: 'Home',
      awayTeamName: 'Away',
    });

    expect(outcomes).toHaveLength(2);
    expect(outcomes[0]?.label).toBe('Home 1-3');
    expect(outcomes[1]?.label).toBe('Away 1-3');
  });

  it('builds uo_team probabilities', () => {
    const probabilities = buildUoTeamProbabilities({
      selectedMarket: 'uo_team',
      activeUoMatrix: [
        [0.5, 0.2],
        [0.2, 0.1],
      ],
      teamLine: 0.5,
    });

    expect(probabilities).not.toBeNull();
    expect(probabilities?.homeOver).toBeCloseTo(0.3 * 100, 6);
    expect(probabilities?.awayOver).toBeCloseTo(0.3 * 100, 6);
  });
});
