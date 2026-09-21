// Test del modello gol classico migliorato:
//  - server-first (prediction_ai)
//  - vantaggio-campo total-preserving (venue tilt + prior)
//  - correzione Dixon-Coles (rialzo pareggi sui bassi punteggi)

import {
  buildPoissonMatrix,
  computeGoalModel,
  matrixProbability,
} from '@/modules/match/upcoming/classic';

const base = {
  homeGoalsFor: 1.4,
  homeGoalsAgainst: 1.1,
  awayGoalsFor: 1.2,
  awayGoalsAgainst: 1.3,
  matchesPlayedHome: 20,
  matchesPlayedAway: 20,
};

describe('computeGoalModel', () => {
  it('server lambdas take precedence (server-first)', () => {
    const out = computeGoalModel({
      ...base,
      serverLambdaHome: 2.1,
      serverLambdaAway: 0.7,
    });
    expect(out.source).toBe('server');
    expect(out.lambdaHome).toBeCloseTo(2.1, 5);
    expect(out.lambdaAway).toBeCloseTo(0.7, 5);
  });

  it('applies a home-advantage tilt while preserving the total', () => {
    const noVenue = computeGoalModel(base);
    const withVenue = computeGoalModel({
      ...base,
      homeVenueGoalsFor: 2.0,
      homeVenueGoalsAgainst: 0.8,
      homeVenueMatches: 12,
      awayVenueGoalsFor: 0.9,
      awayVenueGoalsAgainst: 1.6,
      awayVenueMatches: 12,
    });

    const totalNoVenue = noVenue.lambdaHome + noVenue.lambdaAway;
    const totalWithVenue = withVenue.lambdaHome + withVenue.lambdaAway;

    // Il venue tilt ridistribuisce solo lo split: il totale resta invariato.
    expect(totalWithVenue).toBeCloseTo(totalNoVenue, 5);
    // Con forte segnale casa, la lambda della casa cresce.
    expect(withVenue.lambdaHome).toBeGreaterThan(noVenue.lambdaHome);
    expect(withVenue.source).toBe('venue');
  });

  it('injects a home prior even without venue data (symmetric teams)', () => {
    const symmetric = computeGoalModel({
      homeGoalsFor: 1.3,
      homeGoalsAgainst: 1.3,
      awayGoalsFor: 1.3,
      awayGoalsAgainst: 1.3,
      matchesPlayedHome: 20,
      matchesPlayedAway: 20,
    });
    expect(symmetric.source).toBe('prior');
    // Squadre identiche ma la casa resta leggermente favorita per il prior.
    expect(symmetric.lambdaHome).toBeGreaterThan(symmetric.lambdaAway);
  });
});

describe('buildPoissonMatrix Dixon-Coles', () => {
  it('negative rho lifts the draw mass and keeps a valid distribution', () => {
    const plain = buildPoissonMatrix(1.4, 1.1, 8, 0).matrix;
    const corrected = buildPoissonMatrix(1.4, 1.1, 8, -0.05).matrix;

    const drawPlain = matrixProbability(plain, (h, a) => h === a);
    const drawCorrected = matrixProbability(corrected, (h, a) => h === a);
    expect(drawCorrected).toBeGreaterThan(drawPlain);

    const totalMass = matrixProbability(corrected, () => true);
    expect(totalMass).toBeCloseTo(1, 5);
  });

  it('rho = 0 is identical to the plain product matrix', () => {
    const plain = buildPoissonMatrix(1.6, 1.2, 8, 0).matrix;
    const overUnderPlain = matrixProbability(plain, (h, a) => h + a >= 3);
    const overUnderDefault = matrixProbability(
      buildPoissonMatrix(1.6, 1.2).matrix,
      (h, a) => h + a >= 3,
    );
    expect(overUnderDefault).toBeCloseTo(overUnderPlain, 10);
  });
});
