import { getStandingRuleConfig } from '../constants/standingRules';

describe('standing rule lookup', () => {
  it.each([168, 180, 181, 182, 268, 269, 286, 287, 289, 298])(
    'recognizes provider rule type %s',
    (typeId) => {
      expect(getStandingRuleConfig(typeId)?.labelFallback).toBeTruthy();
    },
  );

  it('does not invent a label for a missing or unrecognized rule', () => {
    expect(getStandingRuleConfig(null)).toBeNull();
    expect(getStandingRuleConfig(999999)).toBeNull();
  });

  it('uses a softer, visible green for the Champions League zone', () => {
    expect(getStandingRuleConfig(180)?.color).toBe('#69C99A');
  });
});
