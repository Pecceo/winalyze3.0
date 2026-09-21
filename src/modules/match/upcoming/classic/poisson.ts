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

  // Split casa/trasferta dei gol (abilita la correzione del vantaggio-campo).
  // Casa = gol della squadra di casa quando gioca IN CASA.
  // Trasferta = gol della squadra ospite quando gioca IN TRASFERTA.
  homeVenueGoalsFor?: number | null;
  homeVenueGoalsAgainst?: number | null;
  homeVenueMatches?: number | null;
  awayVenueGoalsFor?: number | null;
  awayVenueGoalsAgainst?: number | null;
  awayVenueMatches?: number | null;

  // Lambda calibrati dal modello server (prediction_ai): se presenti hanno la precedenza.
  serverLambdaHome?: number | null;
  serverLambdaAway?: number | null;
};

// Da dove arriva lo split casa/trasferta dei lambda:
//  - 'server' : lambda calibrati di prediction_ai
//  - 'venue'  : base + tilt casa/trasferta (dati venue disponibili)
//  - 'prior'  : base + solo prior globale di vantaggio-campo (venue mancante)
//  - 'base'   : solo modello base (fallback estremo)
export type GoalModelSource = 'server' | 'venue' | 'prior' | 'base';

export type GoalModelOutput = {
  lambdaHome: number;
  lambdaAway: number;
  source?: GoalModelSource;
};

export type PoissonMatrix = {
  matrix: number[][];
  size: number;
};

const MIN_LAMBDA = 0.1;
const MAX_LAMBDA = 4.5;
export const DEFAULT_MAX_GOALS_BUCKET = 8;

const EPS = 1e-6;

// Per 1T: fattore tipico ~0.45-0.47 del totale goal.
// (La view userà un fattore esplicito; qui non imponiamo nulla.)
export const DEFAULT_FIRST_HALF_SHARE = 0.45;

// Quota media dei gol che vanno alla squadra di CASA (vantaggio-campo).
// Stima dal backtest (16k+ partite, 23 leghe): casa 1.526 vs trasferta 1.218 -> 0.556.
export const HOME_GOALS_SHARE_PRIOR = 0.556;
// Peso del prior globale di vantaggio-campo quando lo fondiamo con lo split della coppia.
const LEAGUE_PRIOR_WEIGHT = 0.2;
// Shrinkage del segnale venue verso il generale: peso = n / (n + K).
const VENUE_SHRINK_K = 5;
// Correzione Dixon-Coles sui bassi punteggi. Negativo => leggero rialzo dei pareggi (0-0, 1-1).
export const DIXON_COLES_RHO = -0.05;

const MIN_SHARE = 0.05;
const MAX_SHARE = 0.95;
const clampShare = (v: number) =>
  Math.max(MIN_SHARE, Math.min(MAX_SHARE, Number.isFinite(v) ? v : 0.5));

const isNum = (v: number | null | undefined): v is number =>
  v !== null && v !== undefined && Number.isFinite(v);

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
 * Quota gol-casa e peso derivati dallo split casa/trasferta (venue).
 * - share = proxy(casa in casa) / (proxy casa + proxy trasferta)
 * - weight = shrinkage sulla numerosità del campione venue (min match).
 * Torna null se i dati venue non sono disponibili/sufficienti.
 */
function venueShareAndWeight(input: GoalModelInput): { share: number; weight: number } | null {
  const hgf = input.homeVenueGoalsFor;
  const hga = input.homeVenueGoalsAgainst;
  const agf = input.awayVenueGoalsFor;
  const aga = input.awayVenueGoalsAgainst;
  if (!isNum(hgf) || !isNum(hga) || !isNum(agf) || !isNum(aga)) return null;

  const homeMatches = toFinite(input.homeVenueMatches, 0);
  const awayMatches = toFinite(input.awayVenueMatches, 0);
  if (homeMatches <= 0 || awayMatches <= 0) return null;

  // Proxy lambda venue: attacco della casa in casa + difesa dell'ospite in trasferta (e viceversa).
  const venueHome = (hgf + aga) / 2;
  const venueAway = (agf + hga) / 2;
  const venueTotal = venueHome + venueAway;
  if (venueTotal <= 0) return null;

  const minMatches = Math.min(homeMatches, awayMatches);
  return {
    share: venueHome / venueTotal,
    weight: minMatches / (minMatches + VENUE_SHRINK_K),
  };
}

/**
 * computeGoalModel
 * Lambda robusti a più segnali:
 *  1) Server-first: se prediction_ai fornisce lambda calibrati, li usiamo.
 *  2) Base (invariata): media goals + blend "shot on target × conversione" -> definisce il TOTALE.
 *  3) Vantaggio-campo: correzione total-preserving dello split casa/trasferta (venue tilt + prior).
 *     Preservando il totale, i mercati Over/Under restano identici per costruzione.
 */
export function computeGoalModel(input: GoalModelInput): GoalModelOutput {
  // (1) Server-first: lambda calibrati hanno la precedenza.
  const serverHome = input.serverLambdaHome;
  const serverAway = input.serverLambdaAway;
  if (isNum(serverHome) && isNum(serverAway) && serverHome > 0 && serverAway > 0) {
    return {
      lambdaHome: clampLambda(serverHome),
      lambdaAway: clampLambda(serverAway),
      source: 'server',
    };
  }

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

  // (3) Vantaggio-campo: ridistribuiamo lo split MANTENENDO il totale.
  const total = lambdaHome + lambdaAway;
  if (!(total > 0)) {
    return { lambdaHome, lambdaAway, source: 'base' };
  }

  const shareGeneral = lambdaHome / total;
  // Prior globale di vantaggio-campo, fuso col segnale della coppia.
  const shareBase =
    (1 - LEAGUE_PRIOR_WEIGHT) * shareGeneral + LEAGUE_PRIOR_WEIGHT * HOME_GOALS_SHARE_PRIOR;

  const venue = venueShareAndWeight(input);
  const share =
    venue === null
      ? clampShare(shareBase)
      : clampShare(venue.weight * venue.share + (1 - venue.weight) * shareBase);

  return {
    lambdaHome: clampLambda(total * share),
    lambdaAway: clampLambda(total * (1 - share)),
    source: venue === null ? 'prior' : 'venue',
  };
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
  rho = 0,
): PoissonMatrix {
  const lh = clampLambda(lambdaHome);
  const la = clampLambda(lambdaAway);
  const homeMass = buildMassByGoals(lh, maxGoalsBucket);
  const awayMass = buildMassByGoals(la, maxGoalsBucket);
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

  // Correzione Dixon-Coles sui bassi punteggi (dipendenza casa/trasferta a pochi gol).
  // rho < 0 => rialza 0-0 e 1-1 (pareggi) e riduce 1-0 / 0-1. La normalizzazione finale rimette a massa 1.
  if (rho !== 0 && size >= 2) {
    const row0 = matrix[0];
    const row1 = matrix[1];
    if (row0) {
      row0[0] = Math.max(0, (row0[0] ?? 0) * (1 - lh * la * rho));
      row0[1] = Math.max(0, (row0[1] ?? 0) * (1 + lh * rho));
    }
    if (row1) {
      row1[0] = Math.max(0, (row1[0] ?? 0) * (1 + la * rho));
      row1[1] = Math.max(0, (row1[1] ?? 0) * (1 - rho));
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
