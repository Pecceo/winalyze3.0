import { describe, expect, it } from '@jest/globals';

import {
  buildComboChanceOutcomeDefinitions,
  buildComboOutcomeDefinitions,
  computeComboProbability,
} from '../../views/classic/comboEngine';

const baseComboParams = {
  comboLine: 2.5 as const,
  comboTeamLine: 1.5 as const,
  multigolLine: '1-3' as const,
  segnaSide: 'home' as const,
  homeLabel: 'Home',
  awayLabel: 'Away',
};

describe('comboEngine', () => {
  it('builds c01 outcomes with expected cardinality and labels', () => {
    const defs = buildComboOutcomeDefinitions({
      ...baseComboParams,
      comboKey: 'c01_1x2_uo',
    });

    expect(defs).toHaveLength(6);
    expect(defs.map((item) => item.label)).toEqual(
      expect.arrayContaining([
        '1 + Under',
        '1 + Over',
        'X + Under',
        'X + Over',
        '2 + Under',
        '2 + Over',
      ]),
    );
  });

  it('builds c16 outcomes with expected cardinality and labels', () => {
    const defs = buildComboOutcomeDefinitions({
      ...baseComboParams,
      comboKey: 'c16_uo_home_away',
    });

    expect(defs).toHaveLength(4);
    expect(defs.map((item) => item.label)).toEqual(
      expect.arrayContaining(['Under + Under', 'Under + Over', 'Over + Under', 'Over + Over']),
    );
  });

  it('builds c21 outcomes with expected cardinality and labels', () => {
    const defs = buildComboOutcomeDefinitions({
      ...baseComboParams,
      comboKey: 'c21_1t_1x2_uo',
    });

    expect(defs).toHaveLength(6);
    expect(defs.map((item) => item.label)).toEqual(
      expect.arrayContaining([
        '1 + Under',
        '1 + Over',
        'X + Under',
        'X + Over',
        '2 + Under',
        '2 + Over',
      ]),
    );
  });

  it('builds combo chance yes/no outcomes coherently', () => {
    const defs = buildComboChanceOutcomeDefinitions({
      comboChanceKey: 'cc_goal_or_over',
      comboLine: 2.5,
    });

    expect(defs).toHaveLength(2);
    expect(defs.map((item) => item.label)).toEqual(['SI', 'NO']);
  });

  it('keeps combo probability in [0, 1]', () => {
    const matrix = [
      [0.55, 0.25],
      [0.1, 0.1],
    ];

    const probability = computeComboProbability(matrix, (state) => state.hf >= state.af);
    expect(probability).toBeGreaterThanOrEqual(0);
    expect(probability).toBeLessThanOrEqual(1);
  });
});
