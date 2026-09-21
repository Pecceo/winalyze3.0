// File: src/modules/match/upcoming/combined-formations/utils/propsModel.ts
// Descrizione: Modello player-props del modulo Duelli: shrinkage empirical-Bayes, Poisson,
//   moltiplicatori matchup/arbitro, hit-rate empirici e generazione "angles".
// Responsabilità: Funzioni pure e testabili; nessun accesso a rete o stato.
// Utilizzo: Consumato da useCombinedFormations e dai componenti presentazionali.
//
// Fondamento empirico (query su player_stats_match, 365gg, out-of-sample 60gg):
// - relazione monotona media falli -> P(2+ falli): 0.5->2.5 falli/90 = 20%->45%
// - arbitro severo vs permissivo: P(giallo) 16.3% vs 10.9% (+50% relativo)
// - avversari che subiscono molti falli: +14% relativo sui falli commessi
// - regressione verso la media marcata -> shrinkage EB con k pseudo-partite.

export type DuelMetric = 'FALLI_FATTI' | 'FALLI_SUBITI' | 'CONTRASTI' | 'CARTELLINO';

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

// Prior per-90 per gruppo ruolo (da player_stats_match, 365gg, minuti>=20, n>13k per gruppo).
export const POSITION_PRIORS: Record<
  PositionGroup,
  { fouls90: number; drawn90: number; tackles90: number; ycPerMatch: number }
> = {
  GK: { fouls90: 0.02, drawn90: 0.2, tackles90: 0.03, ycPerMatch: 0.059 },
  DEF: { fouls90: 1.044, drawn90: 0.814, tackles90: 1.603, ycPerMatch: 0.17 },
  MID: { fouls90: 1.288, drawn90: 1.261, tackles90: 1.782, ycPerMatch: 0.159 },
  FWD: { fouls90: 1.29, drawn90: 1.449, tackles90: 1.008, ycPerMatch: 0.11 },
};

// Pseudo-partite di shrinkage (empirical Bayes): pesa il prior come k partite da 90'.
export const SHRINK_K = 5;

export type RecentMatchLine = {
  minutes_played: number;
  fouls: number;
  fouls_drawn: number;
  tackles: number;
  yellow_cards: number;
  red_cards: number;
  is_home?: boolean | null;
};

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

// position_id Sportmonks: 24 GK, 25 DEF, 26 MID, 27 FWD. Fallback dalla riga formazione.
export function positionGroup(positionId?: number | null, row?: number | null): PositionGroup {
  if (positionId === 24) return 'GK';
  if (positionId === 25) return 'DEF';
  if (positionId === 26) return 'MID';
  if (positionId === 27) return 'FWD';
  if (typeof row === 'number') {
    if (row === 1) return 'GK';
    if (row === 2) return 'DEF';
    if (row >= 5) return 'FWD';
  }
  return 'MID';
}

// Tasso per-90 con shrinkage EB: (eventi + k*prior90) / (minuti/90 + k).
export function shrunkRatePer90(
  totalEvents: number,
  totalMinutes: number,
  priorPer90: number,
  k: number = SHRINK_K,
): number {
  const matches90 = Math.max(0, totalMinutes) / 90;
  const safeK = Math.max(0.001, k);
  return (Math.max(0, totalEvents) + safeK * Math.max(0, priorPer90)) / (matches90 + safeK);
}

// Probabilità cartellino per-partita con shrinkage EB sul conteggio partite.
export function shrunkCardRate(
  totalYellows: number,
  matchesCount: number,
  priorPerMatch: number,
  k: number = SHRINK_K,
): number {
  const safeK = Math.max(0.001, k);
  return (
    (Math.max(0, totalYellows) + safeK * Math.max(0, priorPerMatch)) /
    (Math.max(0, matchesCount) + safeK)
  );
}

// Minuti attesi: media delle ultime 5 presenze (già filtrate a minuti>0), clamp [30, 90].
export function expectedMinutes(rows: RecentMatchLine[], fallback = 75): number {
  const recent = rows.slice(0, 5).map((r) => r.minutes_played);
  if (recent.length === 0) return fallback;
  const mean = recent.reduce((s, v) => s + v, 0) / recent.length;
  return clamp(Math.round(mean), 30, 90);
}

// Moltiplicatore matchup di zona: rapporto tra pressione degli avversari vicini e prior,
// smorzato dalla confidenza (numero avversari) e limitato a ±15%.
export function matchupMultiplier(opponentValues90: number[], priorPer90: number): number {
  const values = opponentValues90.filter((v) => Number.isFinite(v) && v >= 0);
  if (values.length === 0 || priorPer90 <= 0) return 1;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const rawRatio = mean / priorPer90;
  const confidence = clamp(values.length / 4, 0.3, 1);
  const damped = 1 + (rawRatio - 1) * 0.5 * confidence;
  return clamp(damped, 0.85, 1.15);
}

// Moltiplicatore arbitro: rapporto vs media lega, con bound dedicati per metrica.
export function refereeMultiplier(
  refValue: number | null | undefined,
  leagueValue: number | null | undefined,
  bounds: { min: number; max: number },
): number {
  if (
    typeof refValue !== 'number' ||
    !Number.isFinite(refValue) ||
    typeof leagueValue !== 'number' ||
    !Number.isFinite(leagueValue) ||
    leagueValue <= 0
  ) {
    return 1;
  }
  return clamp(refValue / leagueValue, bounds.min, bounds.max);
}

export const REFEREE_BOUNDS_FOULS = { min: 0.9, max: 1.1 } as const;
export const REFEREE_BOUNDS_CARDS = { min: 0.8, max: 1.25 } as const;

// P(X >= k) per X ~ Poisson(lambda).
export function poissonTailP(lambda: number, k: number): number {
  if (!Number.isFinite(lambda) || lambda <= 0) return 0;
  if (k <= 0) return 1;
  let term = Math.exp(-lambda);
  let cdf = term;
  for (let i = 1; i < k; i += 1) {
    term = (term * lambda) / i;
    cdf += term;
  }
  return clamp(1 - cdf, 0, 1);
}

// Hit-rate empirico sulle ultime N partite.
export function hitRate(
  values: number[],
  threshold: number,
  lastN = 10,
): { hits: number; total: number } {
  const window = values.slice(0, lastN);
  return {
    hits: window.filter((v) => v >= threshold).length,
    total: window.length,
  };
}

export function metricValue(row: RecentMatchLine, metric: DuelMetric): number {
  switch (metric) {
    case 'FALLI_FATTI':
      return row.fouls;
    case 'FALLI_SUBITI':
      return row.fouls_drawn;
    case 'CONTRASTI':
      return row.tackles;
    case 'CARTELLINO':
      return row.yellow_cards + row.red_cards;
    default:
      return 0;
  }
}

// Metrica "speculare" per la pressione degli avversari di zona:
// se guardo i falli FATTI del selezionato, la pressione rilevante è quanti falli SUBISCONO i vicini.
export function mirrorMetric(metric: DuelMetric): DuelMetric {
  switch (metric) {
    case 'FALLI_FATTI':
      return 'FALLI_SUBITI';
    case 'FALLI_SUBITI':
      return 'FALLI_FATTI';
    case 'CONTRASTI':
    case 'CARTELLINO':
    default:
      return 'FALLI_SUBITI';
  }
}

export function priorFor(metric: DuelMetric, group: PositionGroup): number {
  const p = POSITION_PRIORS[group];
  switch (metric) {
    case 'FALLI_FATTI':
      return p.fouls90;
    case 'FALLI_SUBITI':
      return p.drawn90;
    case 'CONTRASTI':
      return p.tackles90;
    case 'CARTELLINO':
      return p.ycPerMatch;
    default:
      return 0;
  }
}

export type PlayerPropsInput = {
  rows: RecentMatchLine[];
  positionId?: number | null;
  formationRow?: number | null;
  // pressione per-90 degli avversari di zona, già nella metrica "speculare"
  zoneOpponentPressure90: number[];
  zoneOpponentPrior90: number;
  referee?: {
    foulsMultiplier: number;
    cardsMultiplier: number;
  } | null;
};

export type PlayerMetricProps = {
  lambdaMatch: number;
  per90: number;
  expMinutes: number;
  p1plus: number;
  p2plus: number;
  p3plus: number;
  pCard: number | null;
  hit2plus: { hits: number; total: number };
  hitCard: { hits: number; total: number };
  sparkline: number[];
  matchupMultiplier: number;
  sampleMatches: number;
};

// Orchestratore per giocatore+metrica: λ attesa nel match e probabilità derivate.
export function computePlayerMetricProps(
  metric: DuelMetric,
  input: PlayerPropsInput,
): PlayerMetricProps {
  const group = positionGroup(input.positionId, input.formationRow);
  const rows = input.rows ?? [];
  const totalMinutes = rows.reduce((s, r) => s + Math.max(0, r.minutes_played), 0);
  const expMin = expectedMinutes(rows);
  const mMatchup = matchupMultiplier(input.zoneOpponentPressure90, input.zoneOpponentPrior90);
  const mRefFouls = input.referee?.foulsMultiplier ?? 1;
  const mRefCards = input.referee?.cardsMultiplier ?? 1;

  // Cartellino: modello per-partita (non per-90) con moltiplicatori dedicati.
  const totalYellows = rows.reduce((s, r) => s + r.yellow_cards, 0);
  const cardBase = shrunkCardRate(totalYellows, rows.length, POSITION_PRIORS[group].ycPerMatch);
  const mMatchupSoft = 1 + (mMatchup - 1) * 0.5;
  const pCard = clamp(cardBase * mRefCards * mMatchupSoft, 0.02, 0.65);

  if (metric === 'CARTELLINO') {
    const cardValues = rows.map((r) => metricValue(r, 'CARTELLINO'));
    return {
      lambdaMatch: pCard,
      per90: cardBase,
      expMinutes: expMin,
      p1plus: pCard,
      p2plus: 0,
      p3plus: 0,
      pCard,
      hit2plus: { hits: 0, total: 0 },
      hitCard: hitRate(cardValues, 1),
      sparkline: cardValues.slice(0, 10),
      matchupMultiplier: mMatchup,
      sampleMatches: rows.length,
    };
  }

  const totalEvents = rows.reduce((s, r) => s + metricValue(r, metric), 0);
  const prior90 = priorFor(metric, group);
  const lambda90 = shrunkRatePer90(totalEvents, totalMinutes, prior90);
  const mRef = metric === 'CONTRASTI' ? 1 : mRefFouls;
  const lambdaMatch = Math.max(0, lambda90 * (expMin / 90) * mMatchup * mRef);

  const values = rows.map((r) => metricValue(r, metric));
  return {
    lambdaMatch,
    per90: lambda90,
    expMinutes: expMin,
    p1plus: poissonTailP(lambdaMatch, 1),
    p2plus: poissonTailP(lambdaMatch, 2),
    p3plus: poissonTailP(lambdaMatch, 3),
    pCard,
    hit2plus: hitRate(values, 2),
    hitCard: hitRate(
      rows.map((r) => metricValue(r, 'CARTELLINO')),
      1,
    ),
    sparkline: values.slice(0, 10),
    matchupMultiplier: mMatchup,
    sampleMatches: rows.length,
  };
}

// ---------------------------------------------------------------------------
// Angles: i migliori spunti del match, calcolati su tutti i giocatori in campo.
// ---------------------------------------------------------------------------

export type AngleReason =
  | { kind: 'per90'; metric: DuelMetric; value: number }
  | { kind: 'hitrate'; metric: DuelMetric; hits: number; total: number; threshold: number }
  | { kind: 'referee'; yellowsPerMatch: number }
  | { kind: 'duel'; opponentName: string; pressure90: number };

export type Angle = {
  id: string;
  kind: 'card' | 'fouls_over' | 'hot_zone';
  playerId: string;
  playerName: string;
  side: 'home' | 'away';
  probability: number;
  reasons: AngleReason[];
  opponentId?: string;
  opponentName?: string;
};

export type AngleCandidate = {
  playerId: string;
  playerName: string;
  side: 'home' | 'away';
  foulsProps: PlayerMetricProps;
  topOpponent?: { id: string; name: string; pressure90: number } | null;
  refereeYellowsPerMatch?: number | null;
  isRefereeStrict?: boolean;
};

const MIN_CARD_PROBABILITY = 0.18;
const MIN_FOULS_OVER_PROBABILITY = 0.35;
const HOT_ZONE_MIN_LAMBDA = 1.3;
const HOT_ZONE_MIN_PRESSURE = 1.6;

export function buildAngles(candidates: AngleCandidate[], maxPerKind = 3): Angle[] {
  const cards: Angle[] = [];
  const overs: Angle[] = [];
  const zones: Angle[] = [];

  for (const c of candidates) {
    const p = c.foulsProps;
    const pCard = p.pCard ?? 0;

    if (pCard >= MIN_CARD_PROBABILITY) {
      const reasons: AngleReason[] = [{ kind: 'per90', metric: 'FALLI_FATTI', value: p.per90 }];
      if (c.isRefereeStrict && typeof c.refereeYellowsPerMatch === 'number') {
        reasons.push({ kind: 'referee', yellowsPerMatch: c.refereeYellowsPerMatch });
      }
      if (c.topOpponent) {
        reasons.push({
          kind: 'duel',
          opponentName: c.topOpponent.name,
          pressure90: c.topOpponent.pressure90,
        });
      }
      cards.push({
        id: `card-${c.playerId}`,
        kind: 'card',
        playerId: c.playerId,
        playerName: c.playerName,
        side: c.side,
        probability: pCard,
        reasons: reasons.slice(0, 3),
      });
    }

    if (p.p2plus >= MIN_FOULS_OVER_PROBABILITY) {
      const reasons: AngleReason[] = [
        {
          kind: 'hitrate',
          metric: 'FALLI_FATTI',
          hits: p.hit2plus.hits,
          total: p.hit2plus.total,
          threshold: 2,
        },
      ];
      if (c.topOpponent) {
        reasons.push({
          kind: 'duel',
          opponentName: c.topOpponent.name,
          pressure90: c.topOpponent.pressure90,
        });
      }
      overs.push({
        id: `fouls-${c.playerId}`,
        kind: 'fouls_over',
        playerId: c.playerId,
        playerName: c.playerName,
        side: c.side,
        probability: p.p2plus,
        reasons: reasons.slice(0, 3),
      });
    }

    if (
      p.lambdaMatch >= HOT_ZONE_MIN_LAMBDA &&
      c.topOpponent &&
      c.topOpponent.pressure90 >= HOT_ZONE_MIN_PRESSURE
    ) {
      zones.push({
        id: `zone-${c.playerId}-${c.topOpponent.id}`,
        kind: 'hot_zone',
        playerId: c.playerId,
        playerName: c.playerName,
        side: c.side,
        probability: p.p2plus,
        reasons: [
          { kind: 'per90', metric: 'FALLI_FATTI', value: p.per90 },
          {
            kind: 'duel',
            opponentName: c.topOpponent.name,
            pressure90: c.topOpponent.pressure90,
          },
        ],
        opponentId: c.topOpponent.id,
        opponentName: c.topOpponent.name,
      });
    }
  }

  const byProbability = (a: Angle, b: Angle) => b.probability - a.probability;
  cards.sort(byProbability);
  overs.sort(byProbability);
  zones.sort(byProbability);

  // Dedup coppie speculari nelle zone calde (stessa coppia vista dai due lati).
  const seenPairs = new Set<string>();
  const dedupedZones = zones.filter((z) => {
    const pairKey = [z.playerId, z.opponentId ?? ''].sort().join('~');
    if (seenPairs.has(pairKey)) return false;
    seenPairs.add(pairKey);
    return true;
  });

  return [
    ...cards.slice(0, maxPerKind),
    ...overs.slice(0, maxPerKind),
    ...dedupedZones.slice(0, 2),
  ];
}
