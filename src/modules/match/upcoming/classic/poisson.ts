// File: src/modules/match/upcoming/classic/poisson.ts
// Descrizione: Modello Poisson pre-match per mercati classici.
// Nota: lavoriamo SOLO con dati disponibili nel DB (team_*_stats: goals + shots + shots on target, ecc.)
// Migliorie principali:
// - Lambda non solo da (GF + opp GA)/2, ma anche da un modello "shot-on-target x conversione"
// - Conversione stimata usando sia attacco (team GF / team SOT) sia difesa avversaria (opp GA / opp SOT conceded)
// - Blend automatico e robusto (fallback se mancano dati / divisione per 0)
// - Parametro maxGoalsBucket invariato e normalizzazione massa più stabile

export type GoalModelInput = {
  // Base (sempre disponibile in TeamStats)
  homeGoalsFor: number;
  homeGoalsAgainst: number;
  awayGoalsFor: number;
  awayGoalsAgainst: number;

  // Extra (se disponibili nel TeamStats selezionato)
  homeShotsOnTargetFor?: number;
  homeShotsOnTargetAgainst?: number;
  awayShotsOnTargetFor?: number;
  awayShotsOnTargetAgainst?: number;

  homeShotsFor?: number;
  homeShotsAgainst?: number;
  awayShotsFor?: number;
  awayShotsAgainst?: number;

  matchesPlayedHome?: number;
  matchesPlayedAway?: number;
};

export type GoalModelOutput = {
  lambdaHome: number;
  lambdaAway: number;
};

export type PoissonMatrix = {
  matrix: number[][];
  size: number;
};

const MIN_LAMBDA = 0.1;
const MAX_LAMBDA = 4.5;
const DEFAULT_MAX_GOALS_BUCKET = 8;

const EPS = 1e-6;

// Per 1T: fattore tipico ~0.45-0.47 del totale goal.
// (La view userà un fattore esplicito; qui non imponiamo nulla.)
export const DEFAULT_FIRST_HALF_SHARE = 0.45;

const toFinite = (value: unknown, fallback = 0) => {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
};

const clamp01 = (v: number) => Math.max(0, Math.min(1, toFinite(v, 0)));

export function clampLambda(value: number): number {
  return Math.max(MIN_LAMBDA, Math.min(MAX_LAMBDA, toFinite(value, MIN_LAMBDA)));
}

function safeDiv(n: number, d: number, fallback = 0): number {
  const dn = toFinite(d, 0);
  if (!Number.isFinite(dn) || Math.abs(dn) < EPS) return fallback;
  return toFinite(n, 0) / dn;
}

function geoMean(a: number, b: number): number {
  const aa = Math.max(EPS, toFinite(a, EPS));
  const bb = Math.max(EPS, toFinite(b, EPS));
  return Math.sqrt(aa * bb);
}

function reliabilityWeight(matchesPlayed: number | undefined): number {
  // Aumenta fiducia progressivamente fino a 10 match (poi satura).
  const m = toFinite(matchesPlayed, 0);
  return clamp01(m / 10);
}

/**
 * Lambda goals-based: media tra attacco squadra e difesa avversaria
 */
function lambdaFromGoals(goalsFor: number, oppGoalsAgainst: number): number {
  return clampLambda((toFinite(goalsFor) + toFinite(oppGoalsAgainst)) / 2);
}

/**
 * Lambda shot-on-target-based:
 * 1) stimo SOT attesi: media tra SOT for e SOT conceded avversario
 * 2) stimo conversione:
 *    - teamConv = GF / SOT_for
 *    - oppConvAllowed = oppGA / oppSOT_conceded
 *    - uso media geometrica per evitare estremi eccessivi
 */
function lambdaFromShotsOnTarget(params: {
  goalsFor: number;
  shotsOnTargetFor: number | undefined;
  oppGoalsAgainst: number;
  oppShotsOnTargetAgainst: number | undefined;
}): number | null {
  const sotFor = toFinite(params.shotsOnTargetFor, 0);
  const sotAgainstOpp = toFinite(params.oppShotsOnTargetAgainst, 0);
  if (sotFor <= 0 || sotAgainstOpp <= 0) return null;

  const expectedSot = Math.max(0, (sotFor + sotAgainstOpp) / 2);

  const teamConv = safeDiv(params.goalsFor, sotFor, 0);
  const oppConvAllowed = safeDiv(params.oppGoalsAgainst, sotAgainstOpp, 0);

  // se uno dei due è 0 (poche info), evita di collassare
  const conv =
    teamConv > 0 && oppConvAllowed > 0
      ? geoMean(teamConv, oppConvAllowed)
      : Math.max(teamConv, oppConvAllowed);

  if (!Number.isFinite(conv) || conv <= 0) return null;

  return clampLambda(expectedSot * conv);
}

function blend(a: number, b: number, w: number): number {
  const ww = clamp01(w);
  return a * (1 - ww) + b * ww;
}

/**
 * computeGoalModel
 * Output lambdas robusti e più informativi usando anche SOT + conversione.
 */
export function computeGoalModel(input: GoalModelInput): GoalModelOutput {
  const baseHome = lambdaFromGoals(input.homeGoalsFor, input.awayGoalsAgainst);
  const baseAway = lambdaFromGoals(input.awayGoalsFor, input.homeGoalsAgainst);

  const sotHome = lambdaFromShotsOnTarget({
    goalsFor: toFinite(input.homeGoalsFor, 0),
    shotsOnTargetFor: input.homeShotsOnTargetFor,
    oppGoalsAgainst: toFinite(input.awayGoalsAgainst, 0),
    oppShotsOnTargetAgainst: input.awayShotsOnTargetAgainst,
  });
  const sotAway = lambdaFromShotsOnTarget({
    goalsFor: toFinite(input.awayGoalsFor, 0),
    shotsOnTargetFor: input.awayShotsOnTargetFor,
    oppGoalsAgainst: toFinite(input.homeGoalsAgainst, 0),
    oppShotsOnTargetAgainst: input.homeShotsOnTargetAgainst,
  });

  // Peso SOT: cresce con disponibilità + con numero match (meno rumore).
  const wHome =
    sotHome === null || sotHome === undefined
      ? 0
      : blend(0.35, 0.65, reliabilityWeight(input.matchesPlayedHome));
  const wAway =
    sotAway === null || sotAway === undefined
      ? 0
      : blend(0.35, 0.65, reliabilityWeight(input.matchesPlayedAway));

  const lambdaHome = clampLambda(
    sotHome === null || sotHome === undefined ? baseHome : blend(baseHome, sotHome, wHome),
  );
  const lambdaAway = clampLambda(
    sotAway === null || sotAway === undefined ? baseAway : blend(baseAway, sotAway, wAway),
  );

  return { lambdaHome, lambdaAway };
}

function poissonPmf(lambda: number, k: number): number {
  if (k < 0) return 0;
  let term = Math.exp(-lambda);
  if (k === 0) return term;
  for (let i = 1; i <= k; i += 1) {
    term = (term * lambda) / i;
  }
  return term;
}

function buildMassByGoals(
  lambda: number,
  maxGoalsBucket: number,
): {
  byGoal: number[];
  tail: number;
} {
  const byGoal = Array.from({ length: maxGoalsBucket + 1 }, (_, idx) => poissonPmf(lambda, idx));
  const sum = byGoal.reduce((acc, val) => acc + val, 0);
  const tail = Math.max(0, 1 - sum);
  return { byGoal, tail };
}

export function buildPoissonMatrix(
  lambdaHome: number,
  lambdaAway: number,
  maxGoalsBucket = DEFAULT_MAX_GOALS_BUCKET,
): PoissonMatrix {
  const homeMass = buildMassByGoals(clampLambda(lambdaHome), maxGoalsBucket);
  const awayMass = buildMassByGoals(clampLambda(lambdaAway), maxGoalsBucket);
  const size = maxGoalsBucket + 1;

  const matrix = Array.from({ length: size }, () => Array.from({ length: size }, () => 0));

  for (let home = 0; home < size; home += 1) {
    const row = matrix[home];
    if (!row) continue;
    const homeGoalProb = homeMass.byGoal[home] ?? 0;
    for (let away = 0; away < size; away += 1) {
      row[away] = homeGoalProb * (awayMass.byGoal[away] ?? 0);
    }
  }

  // Redistribuzione della coda (>= max bucket) nel bucket finale.
  const tailRow = matrix[maxGoalsBucket];
  for (let away = 0; away < size; away += 1) {
    if (!tailRow) continue;
    tailRow[away] = (tailRow[away] ?? 0) + homeMass.tail * (awayMass.byGoal[away] ?? 0);
  }
  for (let home = 0; home < size; home += 1) {
    const row = matrix[home];
    if (!row) continue;
    row[maxGoalsBucket] = (row[maxGoalsBucket] ?? 0) + (homeMass.byGoal[home] ?? 0) * awayMass.tail;
  }
  if (tailRow) {
    tailRow[maxGoalsBucket] = (tailRow[maxGoalsBucket] ?? 0) + homeMass.tail * awayMass.tail;
  }

  // Normalizza massa con tolleranza più larga (evita jitter numerico)
  const totalMass = matrix.flat().reduce((acc, val) => acc + val, 0);
  if (totalMass > 0 && Number.isFinite(totalMass) && Math.abs(1 - totalMass) > 1e-6) {
    for (let home = 0; home < size; home += 1) {
      const row = matrix[home];
      if (!row) continue;
      for (let away = 0; away < size; away += 1) {
        row[away] = (row[away] ?? 0) / totalMass;
      }
    }
  }

  return { matrix, size };
}

export function matrixProbability(
  matrix: number[][],
  predicate: (homeGoals: number, awayGoals: number) => boolean,
): number {
  let acc = 0;
  for (let home = 0; home < matrix.length; home += 1) {
    const row = matrix[home];
    if (!row) continue;
    for (let away = 0; away < row.length; away += 1) {
      if (predicate(home, away)) acc += row[away] ?? 0;
    }
  }
  return acc;
}

export function toPercent(probability: number): number {
  const p = Number.isFinite(probability) ? probability : 0;
  const clamped = Math.max(0, Math.min(1, p));
  return clamped * 100;
}
