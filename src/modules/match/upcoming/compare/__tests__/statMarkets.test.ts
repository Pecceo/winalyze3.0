// Test del motore dei mercati statistici: venue-aware expected, O/U Poisson, confronto lega.

import {
  compareToLeague,
  overUnderForTotal,
  poissonOverProbability,
  primaryOverUnderLine,
  venueExpected,
} from '../utils/statMarkets';

describe('venueExpected', () => {
  it('uses venue values when available', () => {
    const value = venueExpected({
      teamVenueFor: 6,
      oppVenueAgainst: 4,
      teamGeneralFor: 5,
      oppGeneralAgainst: 5,
    });
    expect(value).toBeCloseTo(5, 5); // (6 + 4) / 2
  });

  it('falls back to general when a venue side is missing', () => {
    const value = venueExpected({
      teamVenueFor: null,
      teamGeneralFor: 5,
      oppGeneralAgainst: 3,
    });
    expect(value).toBeCloseTo(4, 5); // (5 + 3) / 2
  });

  it('uses general only when the venue row is absent, not when its metric is null', () => {
    expect(
      venueExpected({
        teamVenueFor: null,
        teamVenueAvailable: false,
        oppVenueAgainst: null,
        oppVenueAvailable: false,
        teamGeneralFor: 5,
        oppGeneralAgainst: 3,
      }),
    ).toBe(4);

    expect(
      venueExpected({
        teamVenueFor: null,
        teamVenueAvailable: true,
        oppVenueAgainst: 3,
        oppVenueAvailable: true,
        teamGeneralFor: 5,
        oppGeneralAgainst: 3,
      }),
    ).toBeNull();
  });

  it('does not convert a missing general metric into zero', () => {
    expect(
      venueExpected({
        teamGeneralFor: null,
        oppGeneralAgainst: 3,
      }),
    ).toBeNull();
  });
});

describe('poissonOverProbability', () => {
  it('matches the analytic Poisson tail', () => {
    // P(X >= 1) con lambda=1 = 1 - e^-1 ≈ 0.6321
    expect(poissonOverProbability(1, 0.5)).toBeCloseTo(1 - Math.exp(-1), 4);
    // P(X >= 2) con lambda=2 = 1 - e^-2 (1 + 2) ≈ 0.5940
    expect(poissonOverProbability(2, 1.5)).toBeCloseTo(1 - Math.exp(-2) * 3, 4);
  });

  it('returns 0 for a non-positive expected total', () => {
    expect(poissonOverProbability(0, 2.5)).toBe(0);
  });
});

describe('overUnderForTotal', () => {
  it('over and under sum to 1 and use the primary line by default', () => {
    const ou = overUnderForTotal(9.6);
    expect(ou.line).toBe(primaryOverUnderLine(9.6));
    expect(ou.over + ou.under).toBeCloseTo(1, 6);
  });
});

describe('compareToLeague', () => {
  it('classifies above / below / inline vs the league benchmark', () => {
    expect(compareToLeague(10, 9)?.direction).toBe('above');
    expect(compareToLeague(8, 9)?.direction).toBe('below');
    expect(compareToLeague(9.2, 9)?.direction).toBe('inline');
  });

  it('returns null when the league benchmark is missing', () => {
    expect(compareToLeague(10, null)).toBeNull();
    expect(compareToLeague(10, 0)).toBeNull();
  });
});
