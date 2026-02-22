import { describe, expect, it } from '@jest/globals';

import {
  CLASSIC_COMBO_CHANCE_OPTIONS,
  CLASSIC_COMBO_MARKET_OPTIONS,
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

  it('builds outcome definitions for all combo and combo chance markets', () => {
    expect(CLASSIC_COMBO_MARKET_OPTIONS).toHaveLength(22);
    expect(CLASSIC_COMBO_CHANCE_OPTIONS).toHaveLength(19);

    CLASSIC_COMBO_MARKET_OPTIONS.forEach((option) => {
      const defs = buildComboOutcomeDefinitions({
        ...baseComboParams,
        comboKey: option.key,
      });
      expect(defs.length).toBeGreaterThan(0);
    });

    CLASSIC_COMBO_CHANCE_OPTIONS.forEach((option) => {
      const defs = buildComboChanceOutcomeDefinitions({
        comboChanceKey: option.key,
        comboLine: 2.5,
      });
      expect(defs.length).toBeGreaterThan(0);
    });
  });

  it('keeps combo probability in [0, 1]', () => {
    const firstHalfMatrix = [
      [0.55, 0.25],
      [0.1, 0.1],
    ];
    const secondHalfMatrix = [
      [0.52, 0.26],
      [0.12, 0.1],
    ];

    const probability = computeComboProbability(
      firstHalfMatrix,
      secondHalfMatrix,
      (state) => state.hf >= state.af,
    );
    expect(probability).toBeGreaterThanOrEqual(0);
    expect(probability).toBeLessThanOrEqual(1);
  });
});
