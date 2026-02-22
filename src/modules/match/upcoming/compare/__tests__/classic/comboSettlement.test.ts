import { describe, expect, it } from '@jest/globals';

import {
  buildComboChanceOutcomeDefinitions,
  buildComboOutcomeDefinitions,
  settleComboOutcome,
} from '../../views/classic/comboEngine';

const baseComboParams = {
  comboLine: 2.5 as const,
  comboTeamLine: 1.5 as const,
  multigolLine: '1-3' as const,
  segnaSide: 'home' as const,
  homeLabel: 'Home',
  awayLabel: 'Away',
};

describe('combo settlement', () => {
  it('returns void when half-time data is required but missing', () => {
    const outcome = buildComboOutcomeDefinitions({
      ...baseComboParams,
      comboKey: 'c21_1t_1x2_uo',
    })[0];
    expect(outcome).toBeDefined();

    const settlement = settleComboOutcome({
      outcome: outcome!,
      scoreHome: 2,
      scoreAway: 1,
      htHome: null,
      htAway: null,
      requiresHalfTimeData: true,
    });

    expect(settlement).toBe('void');
  });

  it('returns void when half-time data is incoherent', () => {
    const outcome = buildComboChanceOutcomeDefinitions({
      comboChanceKey: 'cc_x_1t_or_x_ft',
      comboLine: 2.5,
    })[0];
    expect(outcome).toBeDefined();

    const settlement = settleComboOutcome({
      outcome: outcome!,
      scoreHome: 1,
      scoreAway: 0,
      htHome: 2,
      htAway: 0,
      requiresHalfTimeData: true,
    });

    expect(settlement).toBe('void');
  });

  it('settles FT-only combo even when HT is missing', () => {
    const outcome = buildComboOutcomeDefinitions({
      ...baseComboParams,
      comboKey: 'c01_1x2_uo',
    }).find((item) => item.id === 'c01_1x2_uo-1-Over');
    expect(outcome).toBeDefined();

    const settlement = settleComboOutcome({
      outcome: outcome!,
      scoreHome: 2,
      scoreAway: 1,
      htHome: null,
      htAway: null,
      requiresHalfTimeData: false,
    });

    expect(settlement).toBe('win');
  });
});
