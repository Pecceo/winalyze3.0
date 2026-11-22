import { getStandingRuleConfig, STANDING_RULES } from '../constants/standingRules';

describe('standing rule lookup', () => {
  it.each([
    147, 168, 180, 181, 182, 183, 184, 246, 249, 264, 265, 266, 268, 269, 279, 284, 286, 287, 289,
    293, 298, 299, 307, 111385,
  ])('recognizes provider rule type %s', (typeId) => {
    expect(getStandingRuleConfig(typeId)?.labelFallback).toBeTruthy();
  });

  it('does not invent a label for a missing or unrecognized rule', () => {
    expect(getStandingRuleConfig(null)).toBeNull();
    expect(getStandingRuleConfig(999999)).toBeNull();
  });

  it('uses a softer, visible green for the Champions League zone', () => {
    expect(getStandingRuleConfig(180)?.color).toBe('#3D82F6');
    expect(getStandingRuleConfig(181)?.color).toBe('#F29538');
    expect(getStandingRuleConfig(289)?.color).toBe('#39BF60');
  });

  it('uses a distinct color for every rule type present in the current database snapshot', () => {
    const colors = Object.values(STANDING_RULES).map((rule) => rule.color);
    expect(new Set(colors).size).toBe(colors.length);
    expect(
      Object.keys(STANDING_RULES)
        .map(Number)
        .sort((a, b) => a - b),
    ).toEqual([
      147, 168, 180, 181, 182, 183, 184, 246, 249, 264, 265, 266, 268, 269, 279, 284, 286, 287, 289,
      293, 298, 299, 307, 111385,
    ]);
  });
});
