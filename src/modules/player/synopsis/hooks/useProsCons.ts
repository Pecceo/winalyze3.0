import { THRESHOLDS } from '../constants/thresholds';
import { psy } from '../i18n/register';
import type { GeneralStats } from '../services/schemas';
import type { SynopsisRoleKey } from '../utils/role';

export type ProConConfidence = 'low' | 'medium' | 'high';
export type ProsConsEmptyReason = 'insufficient_sample' | 'role_unmapped' | 'no_signal';

export type ProConItem = {
  id: string;
  title: string;
  description: string;
  evidence: string;
  confidence: ProConConfidence;
  group: string;
};

export type ProsCons = {
  pros: ProConItem[];
  cons: ProConItem[];
  meta: {
    emptyReason?: ProsConsEmptyReason;
    matches: number;
    minutesAvg: number | null;
  };
};

type Candidate = ProConItem & {
  type: 'pro' | 'con';
  strength: number;
  reliability: number;
  score: number;
};

const ROLE_BONUS: Record<SynopsisRoleKey, Record<string, number>> = {
  GK: { availability: 0.1, distribution: 0.1, shotstopping: 0.2 },
  DEF: { aerial: 0.2, defense: 0.2, duels: 0.15, security: 0.1 },
  MID: { creation: 0.2, defense: 0.1, passing: 0.2, security: 0.15 },
  FWD: { creation: 0.15, dribble: 0.15, finishing: 0.25, security: 0.05 },
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const MIN_RELIABLE_EXPECTED_METRIC = 0.01;

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const toNumber = (value: unknown): number | null => (isNumber(value) ? value : null);
const toReliableExpectedMetric = (value: unknown): number | null => {
  const parsed = toNumber(value);
  return parsed !== null && parsed >= MIN_RELIABLE_EXPECTED_METRIC ? parsed : null;
};

const ratio = (num: number | null, den: number | null): number | null =>
  num !== null && den !== null && den > 0 ? num / den : null;

const strengthAbove = (value: number, threshold: number) =>
  clamp((value - threshold) / Math.max(threshold * 0.5, 0.01), 0, 1);

const strengthBelow = (value: number, threshold: number) =>
  clamp((threshold - value) / Math.max(threshold * 0.5, 0.01), 0, 1);

const formatNumber = (value: number | null, fractionDigits = 1) => {
  if (value === null || value === undefined) return 'N/D';
  try {
    return new Intl.NumberFormat('it-IT', {
      maximumFractionDigits: fractionDigits,
      minimumFractionDigits: fractionDigits,
    }).format(value);
  } catch {
    return value.toFixed(fractionDigits);
  }
};

const formatPercent = (value: number | null, fractionDigits = 0) => {
  if (value === null || value === undefined) return 'N/D';
  return `${formatNumber(value, fractionDigits)}%`;
};

const confidenceFromScore = (score: number, reliability: number): ProConConfidence => {
  if (score >= 0.7 || reliability >= 0.8) return 'high';
  if (score >= 0.5 || reliability >= 0.6) return 'medium';
  return 'low';
};

const computeReliability = (matches: number, minutes: number | null) => {
  let rel = clamp(matches / 12, 0, 1);
  if (minutes !== null) {
    if (minutes >= 60) rel += 0.1;
    if (minutes < THRESHOLDS.base.minMinutes) rel -= 0.2;
  }
  return clamp(rel, 0, 1);
};

const volumeFactor = (value: number | null, min: number) =>
  value !== null ? clamp(value / Math.max(min, 0.01), 0, 1) : 0;

const averageAvailable = (values: Array<number | null>) => {
  const available = values.filter((value): value is number => value !== null);
  if (available.length === 0) return 0;
  return clamp(available.reduce((sum, value) => sum + value, 0) / available.length, 0, 1);
};

const joinTextParts = (parts: Array<string | null>) => {
  const filtered = parts.filter((part): part is string => Boolean(part && part.trim()));
  if (filtered.length === 0) return '';
  if (filtered.length === 1) return filtered[0];
  if (filtered.length === 2) return `${filtered[0]} e ${filtered[1]}`;
  return `${filtered.slice(0, -1).join(', ')} e ${filtered[filtered.length - 1]}`;
};

const averageEvidence = (parts: Array<string | null>) => {
  const joined = joinTextParts(parts);
  return joined ? `${joined} di media` : 'Dati non disponibili';
};

function emptyProsCons(
  matches: number,
  minutesAvg: number | null,
  emptyReason?: ProsConsEmptyReason,
) {
  const meta = {
    matches,
    minutesAvg,
    ...(emptyReason ? { emptyReason } : {}),
  };

  return {
    pros: [],
    cons: [],
    meta,
  } satisfies ProsCons;
}

function resolveShotsTotal(
  shotsTotal: number | null,
  shotsOnTarget: number | null,
  shotsOffTarget: number | null,
) {
  if (shotsTotal !== null && shotsTotal > 0) return shotsTotal;
  if (shotsOnTarget !== null && shotsOffTarget !== null) return shotsOnTarget + shotsOffTarget;
  if (shotsOnTarget !== null && shotsOnTarget > 0) return shotsOnTarget;
  return null;
}

function resolveDribbleAttempts(dribbleAttempts: number | null, dribbles: number | null) {
  if (dribbleAttempts !== null && dribbleAttempts > 0) return dribbleAttempts;
  if (dribbles !== null && dribbles > 0) return dribbles;
  return null;
}

export function useProsCons(
  stats: GeneralStats | null,
  opts?: { role?: SynopsisRoleKey; sidelinedCount?: number },
): ProsCons {
  if (!stats) return emptyProsCons(0, null, 'insufficient_sample');

  const matches = isNumber(stats.matches_played) ? stats.matches_played : 0;
  const minutes = toNumber(stats.minutes_played_avg);
  const role = opts?.role;

  if (
    matches < THRESHOLDS.base.minMatches ||
    minutes === null ||
    minutes < THRESHOLDS.base.minMinutes
  ) {
    return emptyProsCons(matches, minutes, 'insufficient_sample');
  }

  if (!role) {
    return emptyProsCons(matches, minutes, 'role_unmapped');
  }

  const baseReliability = computeReliability(matches, minutes);
  const minReliability = THRESHOLDS.reliability.min;

  const goalsAvg = toNumber(stats.goals_avg);
  const expectedGoalsAvg = toReliableExpectedMetric(stats.expected_goals_avg);
  const assistsAvg = toNumber(stats.assists_avg);
  const expectedAssistsAvg = toReliableExpectedMetric(stats.expected_assists_avg);
  const shotsTotalRaw = toNumber(stats.shots_total_avg);
  const shotsOnTarget = toNumber(stats.shots_on_target_avg);
  const shotsOffTarget = toNumber(stats.shots_off_target_avg);
  const shotsTotal = resolveShotsTotal(shotsTotalRaw, shotsOnTarget, shotsOffTarget);
  const keyPasses = toNumber(stats.key_passes_avg);
  const bigChancesCreated = toNumber(stats.big_chances_created_avg);
  const bigChancesMissed = toNumber(stats.big_chances_missed_avg);
  const passes = toNumber(stats.passes_avg);
  const passAccuracy = toNumber(stats.accurate_passes_percentage_avg);
  const passesFinalThird = toNumber(stats.passes_in_final_third_avg);
  const backwardPasses = toNumber(stats.backward_passes_avg);
  const dribbles = toNumber(stats.successful_dribbles_avg);
  const dribbleAttemptsRaw = toNumber(stats.dribble_attempts_avg);
  const dribbleAttempts = resolveDribbleAttempts(dribbleAttemptsRaw, dribbles);
  const interceptions = toNumber(stats.interceptions_avg);
  const tackles = toNumber(stats.tackles_avg);
  const duelsWon = toNumber(stats.duels_won_avg);
  const duelsLost = toNumber(stats.duels_lost_avg);
  const totalDuels =
    toNumber(stats.total_duels_avg) ??
    (duelsWon !== null && duelsLost !== null ? duelsWon + duelsLost : null);
  const aerialWon = toNumber(stats.aerials_won_avg);
  const aerialLost = toNumber(stats.aerials_lost_avg);
  const totalAerials = aerialWon !== null && aerialLost !== null ? aerialWon + aerialLost : null;
  const fouls = toNumber(stats.fouls_avg);
  const dribbledPast = toNumber(stats.dribbled_past_avg);
  const clearances = toNumber(stats.clearances_avg);
  const dispossessed = toNumber(stats.dispossessed_avg);
  const possessionLost = toNumber(stats.possession_lost_avg);
  const recoveries = toNumber(stats.ball_recovery_avg);
  const saves = toNumber(stats.saves_avg);
  const cleanSheets = toNumber(stats.cleansheets_avg);
  const goalsConceded = toNumber(stats.goals_conceded_avg);
  const preventedGoals = toNumber(stats.expected_goals_prevented_avg);
  const yellowCards = isNumber(stats.total_yellow_cards) ? stats.total_yellow_cards : null;
  const redCards = isNumber(stats.total_red_cards) ? stats.total_red_cards : null;

  const knownShotAttempts =
    shotsOnTarget !== null && shotsOffTarget !== null
      ? shotsOnTarget + shotsOffTarget
      : shotsTotalRaw !== null && shotsTotalRaw > 0
        ? shotsTotalRaw
        : null;
  const shotAccuracy = ratio(shotsOnTarget, knownShotAttempts);
  const goalConversion = ratio(goalsAvg, knownShotAttempts);
  const dribbleSuccessRate =
    dribbleAttemptsRaw !== null && dribbleAttemptsRaw > 0
      ? ratio(dribbles, dribbleAttemptsRaw)
      : null;
  const duelWinRate = ratio(duelsWon, totalDuels);
  const aerialWinRate = ratio(aerialWon, totalAerials);
  const finalThirdRate = ratio(passesFinalThird, passes);
  const backwardRate = ratio(backwardPasses, passes);
  const ballSecurityIndex =
    passes !== null ? ((possessionLost ?? 0) + (dispossessed ?? 0)) / Math.max(passes, 1) : null;
  const cardsPerMatch =
    matches > 0 && (yellowCards !== null || redCards !== null)
      ? ((yellowCards ?? 0) + (redCards ?? 0) * 2) / matches
      : null;

  const canUseStandardMatches = matches >= THRESHOLDS.matches.standard;
  const canUseExtendedMatches = matches >= THRESHOLDS.matches.extended;
  const candidates: Candidate[] = [];

  const pushCandidate = (candidate: {
    type: 'pro' | 'con';
    id: string;
    title: string;
    description: string;
    evidence: string;
    group: string;
    strength: number;
    reliabilityMultiplier?: number;
  }) => {
    if (candidate.strength <= 0) return;

    const reliability = clamp(baseReliability * (candidate.reliabilityMultiplier ?? 1), 0, 1);
    if (reliability < minReliability) return;

    const roleBonus = ROLE_BONUS[role]?.[candidate.group] ?? 0;
    const score = candidate.strength * reliability * (1 + roleBonus);
    candidates.push({
      ...candidate,
      confidence: confidenceFromScore(score, reliability),
      reliability,
      score,
    });
  };

  const pushAvailability = () => {
    if (!canUseExtendedMatches || minutes === null) return;
    if (minutes >= THRESHOLDS.minutes.stakanovista) {
      pushCandidate({
        type: 'pro',
        id: 'availability-workhorse',
        group: 'availability',
        strength: strengthAbove(minutes, THRESHOLDS.minutes.stakanovista),
        title: psy('prosCons.workhorse.title', 'Stakanovista'),
        description: psy(
          'prosCons.workhorse.desc',
          'Sta dentro la partita a lungo e dà continuità di minutaggio.',
        ),
        evidence: psy(
          'prosCons.workhorse.evidence',
          `${formatNumber(minutes)} minuti medi a partita su ${matches} presenze`,
        ),
      });
    }
  };

  const pushInjuryRisk = () => {
    if ((opts?.sidelinedCount ?? 0) <= THRESHOLDS.sidelined.highCount) return;
    pushCandidate({
      type: 'con',
      id: 'injury-risk',
      group: 'availability',
      strength: strengthAbove(opts?.sidelinedCount ?? 0, THRESHOLDS.sidelined.highCount),
      title: psy('prosCons.injured.title', 'Disponibilità fragile'),
      description: psy('prosCons.injured.desc', 'La continuità fisica resta un punto di domanda.'),
      evidence: psy(
        'prosCons.injured.evidence',
        `${opts?.sidelinedCount ?? 0} assenze/infortuni registrati`,
      ),
    });
  };

  if (role === 'GK') {
    if (
      canUseStandardMatches &&
      ((preventedGoals !== null && preventedGoals >= THRESHOLDS.preventedGoals.good) ||
        (goalsConceded !== null && goalsConceded <= THRESHOLDS.goalsConceded.good) ||
        (cleanSheets !== null && cleanSheets >= THRESHOLDS.cleanSheets.good))
    ) {
      const preventedStrength =
        preventedGoals !== null ? strengthAbove(preventedGoals, THRESHOLDS.preventedGoals.good) : 0;
      const concededStrength =
        goalsConceded !== null ? strengthBelow(goalsConceded, THRESHOLDS.goalsConceded.good) : 0;
      const cleanSheetStrength =
        cleanSheets !== null ? strengthAbove(cleanSheets, THRESHOLDS.cleanSheets.good) : 0;
      const strongest = Math.max(preventedStrength, concededStrength, cleanSheetStrength);
      const evidence =
        preventedStrength >= concededStrength && preventedStrength >= cleanSheetStrength
          ? psy(
              'prosCons.goalkeeper.shotstop.evidencePrevented',
              `${formatNumber(preventedGoals, 2)} xG evitati di media`,
            )
          : cleanSheetStrength >= concededStrength
            ? psy(
                'prosCons.goalkeeper.shotstop.evidenceCleansheets',
                `${formatNumber(cleanSheets, 2)} clean sheet di media`,
              )
            : psy(
                'prosCons.goalkeeper.shotstop.evidenceConceded',
                `${formatNumber(goalsConceded, 2)} gol subiti di media`,
              );
      pushCandidate({
        type: 'pro',
        id: 'goalkeeper-shotstop',
        group: 'shotstopping',
        strength: strongest,
        title: psy('prosCons.goalkeeper.shotstop.title', 'Tiene la porta al sicuro'),
        description: psy(
          'prosCons.goalkeeper.shotstop.desc',
          'Tra i pali abbassa l’impatto dei tiri subiti e dà sicurezza al reparto.',
        ),
        evidence,
      });
    }

    if (canUseStandardMatches && saves !== null && saves >= THRESHOLDS.saves.high) {
      pushCandidate({
        type: 'pro',
        id: 'goalkeeper-busy',
        group: 'shotstopping',
        strength: strengthAbove(saves, THRESHOLDS.saves.high),
        title: psy('prosCons.goalkeeper.saves.title', 'Reattivo tra i pali'),
        description: psy(
          'prosCons.goalkeeper.saves.desc',
          'Quando viene chiamato in causa, risponde presente con continuità.',
        ),
        evidence: psy(
          'prosCons.goalkeeper.saves.evidence',
          `${formatNumber(saves)} parate di media`,
        ),
      });
    }

    if (
      canUseStandardMatches &&
      passAccuracy !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      passAccuracy >= THRESHOLDS.passingAccuracy.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'goalkeeper-distribution',
        group: 'distribution',
        strength: strengthAbove(passAccuracy, THRESHOLDS.passingAccuracy.good),
        title: psy('prosCons.goalkeeper.distribution.title', 'Impostazione affidabile'),
        description: psy(
          'prosCons.goalkeeper.distribution.desc',
          'Partecipa alla prima uscita senza sporcare troppo la manovra.',
        ),
        evidence: psy(
          'prosCons.goalkeeper.distribution.evidence',
          `${formatPercent(passAccuracy)} di precisione su ${formatNumber(passes)} passaggi medi`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      goalsConceded !== null &&
      goalsConceded >= THRESHOLDS.goalsConceded.high
    ) {
      pushCandidate({
        type: 'con',
        id: 'goalkeeper-conceded',
        group: 'shotstopping',
        strength: strengthAbove(goalsConceded, THRESHOLDS.goalsConceded.high),
        title: psy('prosCons.goalkeeper.conceded.title', 'Subisce troppo'),
        description: psy(
          'prosCons.goalkeeper.conceded.desc',
          'Il volume di gol concessi resta troppo alto per il campione raccolto.',
        ),
        evidence: psy(
          'prosCons.goalkeeper.conceded.evidence',
          `${formatNumber(goalsConceded, 2)} gol subiti di media`,
        ),
      });
    }

    if (
      canUseStandardMatches &&
      passAccuracy !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      passAccuracy <= THRESHOLDS.passingAccuracy.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'goalkeeper-distribution-risk',
        group: 'distribution',
        strength: strengthBelow(passAccuracy, THRESHOLDS.passingAccuracy.low),
        title: psy('prosCons.goalkeeper.distributionRisk.title', 'Distribuzione da pulire'),
        description: psy(
          'prosCons.goalkeeper.distributionRisk.desc',
          'Quando viene coinvolto nella manovra, la prima uscita perde pulizia.',
        ),
        evidence: psy(
          'prosCons.goalkeeper.distributionRisk.evidence',
          `${formatPercent(passAccuracy)} di precisione su ${formatNumber(passes)} passaggi medi`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }
  }

  if (role === 'DEF') {
    if (
      canUseStandardMatches &&
      duelWinRate !== null &&
      totalDuels !== null &&
      totalDuels >= THRESHOLDS.volume.duels &&
      duelWinRate >= THRESHOLDS.duelWin.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'defender-duels',
        group: 'duels',
        strength: strengthAbove(duelWinRate, THRESHOLDS.duelWin.good),
        title: psy('prosCons.duels.title', 'Forte nei duelli'),
        description: psy('prosCons.duels.desc', 'Regge il corpo a corpo e sporca tanti palloni.'),
        evidence: psy(
          'prosCons.duels.evidence',
          `${formatPercent(duelWinRate !== null ? duelWinRate * 100 : null)} su ${formatNumber(totalDuels)} duelli medi`,
        ),
        reliabilityMultiplier: volumeFactor(totalDuels, THRESHOLDS.volume.duels),
      });
    }

    if (
      canUseStandardMatches &&
      aerialWinRate !== null &&
      totalAerials !== null &&
      totalAerials >= THRESHOLDS.volume.aerials &&
      aerialWinRate >= THRESHOLDS.aerialWin.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'defender-aerial',
        group: 'aerial',
        strength: strengthAbove(aerialWinRate, THRESHOLDS.aerialWin.good),
        title: psy('prosCons.aerials.title', 'Dominante nel gioco aereo'),
        description: psy('prosCons.aerials.desc', 'Sulle palle alte si fa sentire e concede poco.'),
        evidence: psy(
          'prosCons.aerials.evidence',
          `${formatPercent(aerialWinRate !== null ? aerialWinRate * 100 : null)} su ${formatNumber(totalAerials)} duelli aerei medi`,
        ),
        reliabilityMultiplier: volumeFactor(totalAerials, THRESHOLDS.volume.aerials),
      });
    }

    if (canUseStandardMatches && clearances !== null && clearances >= THRESHOLDS.clearances.high) {
      pushCandidate({
        type: 'pro',
        id: 'defender-clearances',
        group: 'defense',
        strength: strengthAbove(clearances, THRESHOLDS.clearances.high),
        title: psy('prosCons.clearances.title', 'Muro difensivo'),
        description: psy(
          'prosCons.clearances.desc',
          'Quando l’area si sporca, pulisce con continuità.',
        ),
        evidence: psy(
          'prosCons.clearances.evidence',
          `${formatNumber(clearances)} liberazioni di media`,
        ),
      });
    }

    if (
      canUseStandardMatches &&
      passAccuracy !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      passAccuracy >= THRESHOLDS.passingAccuracy.good &&
      (ballSecurityIndex === null || ballSecurityIndex < 0.45)
    ) {
      pushCandidate({
        type: 'pro',
        id: 'defender-build-up',
        group: 'security',
        strength: strengthAbove(passAccuracy, THRESHOLDS.passingAccuracy.good),
        title: psy('prosCons.defender.buildUp.title', 'Uscita palla pulita'),
        description: psy(
          'prosCons.defender.buildUp.desc',
          'Sa uscire da dietro senza portare confusione nella prima costruzione.',
        ),
        evidence: psy(
          'prosCons.defender.buildUp.evidence',
          `${formatPercent(passAccuracy)} di precisione su ${formatNumber(passes)} passaggi medi`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      duelWinRate !== null &&
      totalDuels !== null &&
      totalDuels >= THRESHOLDS.volume.duels &&
      duelWinRate <= THRESHOLDS.duelWin.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'defender-duels-poor',
        group: 'duels',
        strength: strengthBelow(duelWinRate, THRESHOLDS.duelWin.low),
        title: psy('prosCons.duelsPoor.title', 'Soffre nei duelli'),
        description: psy(
          'prosCons.duelsPoor.desc',
          'Nel contatto diretto tende ad andare sotto troppo spesso.',
        ),
        evidence: psy(
          'prosCons.duelsPoor.evidence',
          `${formatPercent(duelWinRate !== null ? duelWinRate * 100 : null)} su ${formatNumber(totalDuels)} duelli medi`,
        ),
        reliabilityMultiplier: volumeFactor(totalDuels, THRESHOLDS.volume.duels),
      });
    }

    if (
      canUseStandardMatches &&
      dribbledPast !== null &&
      dribbledPast >= THRESHOLDS.dribbledPast.high
    ) {
      pushCandidate({
        type: 'con',
        id: 'defender-onevone',
        group: 'defense',
        strength: strengthAbove(dribbledPast, THRESHOLDS.dribbledPast.high),
        title: psy('prosCons.dribbledPast.title', 'Saltato spesso'),
        description: psy(
          'prosCons.dribbledPast.desc',
          'Nell’uno contro uno concede troppo campo all’avversario.',
        ),
        evidence: psy(
          'prosCons.dribbledPast.evidence',
          `${formatNumber(dribbledPast)} volte saltato di media`,
        ),
      });
    }
  }

  if (role === 'MID') {
    const creationStrength = averageAvailable([
      keyPasses !== null ? strengthAbove(keyPasses, THRESHOLDS.keyPasses.high) : null,
      assistsAvg !== null ? strengthAbove(assistsAvg, THRESHOLDS.assists.high) : null,
      bigChancesCreated !== null
        ? strengthAbove(bigChancesCreated, THRESHOLDS.bigChancesCreated.high)
        : null,
      expectedAssistsAvg !== null
        ? strengthAbove(expectedAssistsAvg, THRESHOLDS.expectedAssists.high)
        : null,
    ]);
    if (canUseStandardMatches && creationStrength > 0) {
      pushCandidate({
        type: 'pro',
        id: 'mid-creator',
        group: 'creation',
        strength: creationStrength,
        title: psy('prosCons.creatore.title', 'Creatore'),
        description: psy(
          'prosCons.creatore.desc',
          'Tra le linee trova giocate che mandano i compagni alla conclusione.',
        ),
        evidence: psy(
          'prosCons.creatore.evidence',
          averageEvidence([
            assistsAvg !== null ? `${formatNumber(assistsAvg, 2)} assist` : null,
            keyPasses !== null ? `${formatNumber(keyPasses)} key pass` : null,
            bigChancesCreated !== null
              ? `${formatNumber(bigChancesCreated, 2)} big chance create`
              : null,
            expectedAssistsAvg !== null ? `${formatNumber(expectedAssistsAvg, 2)} xA` : null,
          ]),
        ),
      });
    }

    if (
      canUseStandardMatches &&
      finalThirdRate !== null &&
      backwardRate !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      finalThirdRate >= THRESHOLDS.finalThirdRate.high &&
      backwardRate <= THRESHOLDS.backwardRate.low
    ) {
      pushCandidate({
        type: 'pro',
        id: 'mid-progressive',
        group: 'passing',
        strength: strengthAbove(finalThirdRate, THRESHOLDS.finalThirdRate.high),
        title: psy('prosCons.vertical.title', 'Verticale'),
        description: psy(
          'prosCons.vertical.desc',
          'Preferisce linee che fanno avanzare l’azione, non solo possesso sterile.',
        ),
        evidence: psy(
          'prosCons.vertical.evidence',
          `${formatPercent(finalThirdRate * 100)} dei passaggi nell’ultimo terzo con solo ${formatPercent(backwardRate * 100)} all’indietro`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      passAccuracy !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      passAccuracy >= THRESHOLDS.passingAccuracy.good &&
      (ballSecurityIndex === null || ballSecurityIndex < 0.45)
    ) {
      pushCandidate({
        type: 'pro',
        id: 'mid-secure',
        group: 'security',
        strength: strengthAbove(passAccuracy, THRESHOLDS.passingAccuracy.good),
        title: psy('prosCons.safePasser.title', 'Affidabile nel possesso'),
        description: psy(
          'prosCons.safePasser.desc',
          'Tocca tanto pallone senza sporcare la manovra.',
        ),
        evidence: psy(
          'prosCons.safePasser.evidence',
          `${formatPercent(passAccuracy)} di precisione con indice di sicurezza ${formatNumber(ballSecurityIndex, 2)}`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      recoveries !== null &&
      interceptions !== null &&
      (recoveries >= THRESHOLDS.recoveries.high || interceptions >= THRESHOLDS.interceptions.high)
    ) {
      const defensiveStrength = clamp(
        Math.max(
          strengthAbove(recoveries, THRESHOLDS.recoveries.high),
          strengthAbove(interceptions, THRESHOLDS.interceptions.high),
        ),
        0,
        1,
      );
      pushCandidate({
        type: 'pro',
        id: 'mid-recovery',
        group: 'defense',
        strength: defensiveStrength,
        title: psy('prosCons.recovery.title', 'Recuperatore'),
        description: psy(
          'prosCons.recovery.desc',
          'È presente sulle seconde palle e riporta spesso il possesso dalla sua parte.',
        ),
        evidence: psy(
          'prosCons.recovery.evidence',
          `${formatNumber(recoveries)} recuperi e ${formatNumber(interceptions)} intercetti di media`,
        ),
      });
    }

    if (
      canUseStandardMatches &&
      (keyPasses === null || keyPasses <= THRESHOLDS.keyPasses.low) &&
      (bigChancesCreated === null ||
        bigChancesCreated < THRESHOLDS.bigChancesCreated.high * 0.35) &&
      (assistsAvg === null || assistsAvg < THRESHOLDS.assists.high * 0.4)
    ) {
      pushCandidate({
        type: 'con',
        id: 'mid-low-creation',
        group: 'creation',
        strength: averageAvailable([
          keyPasses !== null ? strengthBelow(keyPasses, THRESHOLDS.keyPasses.low) : null,
          bigChancesCreated !== null
            ? strengthBelow(bigChancesCreated, THRESHOLDS.bigChancesCreated.high * 0.35)
            : null,
          assistsAvg !== null ? strengthBelow(assistsAvg, THRESHOLDS.assists.high * 0.4) : null,
        ]),
        title: psy('prosCons.lowOutput.title', 'Poca produzione offensiva'),
        description: psy(
          'prosCons.lowOutput.desc',
          'Pochi assist e poca rifinitura utile nella trequarti.',
        ),
        evidence: psy(
          'prosCons.lowOutput.evidence',
          averageEvidence([
            assistsAvg !== null ? `${formatNumber(assistsAvg, 2)} assist` : null,
            keyPasses !== null ? `${formatNumber(keyPasses)} key pass` : null,
            bigChancesCreated !== null
              ? `${formatNumber(bigChancesCreated, 2)} big chance create`
              : null,
          ]),
        ),
      });
    }
  }

  if (role === 'FWD') {
    const finishingStrength = averageAvailable([
      goalsAvg !== null ? strengthAbove(goalsAvg, THRESHOLDS.goals.high) : null,
      expectedGoalsAvg !== null
        ? strengthAbove(expectedGoalsAvg, THRESHOLDS.expectedGoals.high)
        : null,
      goalConversion !== null ? strengthAbove(goalConversion, THRESHOLDS.conversion.good) : null,
    ]);

    if (canUseStandardMatches && finishingStrength > 0) {
      pushCandidate({
        type: 'pro',
        id: 'fwd-finishing',
        group: 'finishing',
        strength: finishingStrength,
        title: psy('prosCons.finalizzatore.title', 'Finalizzatore'),
        description: psy(
          'prosCons.finalizzatore.desc',
          'Quando arriva al tiro, lascia il segno con buona continuità.',
        ),
        evidence: psy(
          'prosCons.finalizzatore.evidence',
          joinTextParts([
            goalsAvg !== null ? `${formatNumber(goalsAvg, 2)} gol` : null,
            expectedGoalsAvg !== null ? `${formatNumber(expectedGoalsAvg, 2)} xG` : null,
            shotsTotal !== null ? `${formatNumber(shotsTotal)} tiri` : null,
            goalConversion !== null
              ? `conversione ${formatPercent(goalConversion !== null ? goalConversion * 100 : null)}`
              : null,
          ]),
        ),
        reliabilityMultiplier: volumeFactor(shotsTotal, THRESHOLDS.volume.shots),
      });
    }

    if (canUseStandardMatches && shotsTotal !== null && shotsTotal >= THRESHOLDS.volume.shotsHigh) {
      pushCandidate({
        type: 'pro',
        id: 'fwd-shot-volume',
        group: 'finishing',
        strength: strengthAbove(shotsTotal, THRESHOLDS.volume.shotsHigh),
        title: psy('prosCons.highShots.title', 'Alta frequenza di tiro'),
        description: psy(
          'prosCons.highShots.desc',
          'Si prende spesso la responsabilità della conclusione.',
        ),
        evidence: psy(
          'prosCons.highShots.evidence',
          `${formatNumber(shotsTotal)} tiri medi, ${formatNumber(shotsOnTarget)} nello specchio`,
        ),
        reliabilityMultiplier: volumeFactor(shotsTotal, THRESHOLDS.volume.shots),
      });
    }

    const dribbleFallbackActive =
      dribbles !== null &&
      dribbles >= THRESHOLDS.volume.dribbles &&
      (dribbleAttemptsRaw === null || dribbleAttemptsRaw <= 0);
    if (
      canUseStandardMatches &&
      ((dribbleSuccessRate !== null &&
        dribbleAttempts !== null &&
        dribbleAttempts >= THRESHOLDS.volume.dribbles &&
        dribbleSuccessRate >= THRESHOLDS.dribbleSuccess.good) ||
        dribbleFallbackActive)
    ) {
      const strength = dribbleFallbackActive
        ? strengthAbove(dribbles ?? 0, THRESHOLDS.volume.dribbles)
        : strengthAbove(dribbleSuccessRate ?? 0, THRESHOLDS.dribbleSuccess.good);
      pushCandidate({
        type: 'pro',
        id: 'fwd-dribble',
        group: 'dribble',
        strength,
        title: psy('prosCons.dribbler.title', 'Dribbling utile'),
        description: dribbleFallbackActive
          ? psy(
              'prosCons.dribbler.descFallback',
              'I tentativi non sono esposti, ma il volume di dribbling riusciti resta alto.',
            )
          : psy('prosCons.dribbler.desc', 'Quando punta l’uomo, crea davvero vantaggio.'),
        evidence: dribbleFallbackActive
          ? psy(
              'prosCons.dribbler.evidenceFallback',
              `${formatNumber(dribbles)} dribbling riusciti di media (tentativi non disponibili)`,
            )
          : psy(
              'prosCons.dribbler.evidence',
              `${formatPercent(dribbleSuccessRate !== null ? dribbleSuccessRate * 100 : null)} di riuscita su ${formatNumber(dribbleAttempts)} tentativi medi`,
            ),
        reliabilityMultiplier: volumeFactor(
          dribbleAttempts ?? dribbles,
          THRESHOLDS.volume.dribbles,
        ),
      });
    }

    const creationStrength = averageAvailable([
      assistsAvg !== null ? strengthAbove(assistsAvg, THRESHOLDS.assists.high) : null,
      keyPasses !== null ? strengthAbove(keyPasses, THRESHOLDS.keyPasses.high) : null,
      bigChancesCreated !== null
        ? strengthAbove(bigChancesCreated, THRESHOLDS.bigChancesCreated.high)
        : null,
      expectedAssistsAvg !== null
        ? strengthAbove(expectedAssistsAvg, THRESHOLDS.expectedAssists.high)
        : null,
    ]);
    if (canUseStandardMatches && creationStrength > 0) {
      pushCandidate({
        type: 'pro',
        id: 'fwd-creator',
        group: 'creation',
        strength: creationStrength,
        title: psy('prosCons.creatore.title', 'Creatore'),
        description: psy(
          'prosCons.creatore.desc',
          'Non pensa solo a chiudere: sa anche mandare i compagni alla conclusione.',
        ),
        evidence: psy(
          'prosCons.creatore.evidenceForward',
          averageEvidence([
            assistsAvg !== null ? `${formatNumber(assistsAvg, 2)} assist` : null,
            keyPasses !== null ? `${formatNumber(keyPasses)} key pass` : null,
            bigChancesCreated !== null
              ? `${formatNumber(bigChancesCreated, 2)} big chance create`
              : null,
            expectedAssistsAvg !== null ? `${formatNumber(expectedAssistsAvg, 2)} xA` : null,
          ]),
        ),
      });
    }

    if (
      canUseStandardMatches &&
      (goalsAvg === null || goalsAvg <= 0.1) &&
      (keyPasses === null || keyPasses <= THRESHOLDS.keyPasses.low) &&
      (assistsAvg === null || assistsAvg <= 0.1) &&
      (bigChancesCreated === null || bigChancesCreated < THRESHOLDS.bigChancesCreated.high * 0.35)
    ) {
      pushCandidate({
        type: 'con',
        id: 'fwd-low-output',
        group: 'creation',
        strength: averageAvailable([
          goalsAvg !== null ? strengthBelow(goalsAvg, 0.1) : null,
          assistsAvg !== null ? strengthBelow(assistsAvg, 0.1) : null,
          keyPasses !== null ? strengthBelow(keyPasses, THRESHOLDS.keyPasses.low) : null,
          bigChancesCreated !== null
            ? strengthBelow(bigChancesCreated, THRESHOLDS.bigChancesCreated.high * 0.35)
            : null,
        ]),
        title: psy('prosCons.lowOutput.title', 'Poca produzione offensiva'),
        description: psy('prosCons.lowOutput.desc', 'Pochi gol, assist e occasioni create.'),
        evidence: psy(
          'prosCons.lowOutput.evidenceForward',
          averageEvidence([
            goalsAvg !== null ? `${formatNumber(goalsAvg, 2)} gol` : null,
            assistsAvg !== null ? `${formatNumber(assistsAvg, 2)} assist` : null,
            keyPasses !== null ? `${formatNumber(keyPasses)} key pass` : null,
            bigChancesCreated !== null
              ? `${formatNumber(bigChancesCreated, 2)} big chance create`
              : null,
          ]),
        ),
      });
    }

    if (
      canUseStandardMatches &&
      ((shotAccuracy !== null &&
        shotsTotal !== null &&
        shotsTotal >= THRESHOLDS.volume.shots &&
        shotAccuracy <= THRESHOLDS.shotAccuracy.low) ||
        (bigChancesMissed !== null && bigChancesMissed >= THRESHOLDS.bigChancesMissed.high))
    ) {
      const poorAccuracyStrength =
        shotAccuracy !== null ? strengthBelow(shotAccuracy, THRESHOLDS.shotAccuracy.low) : 0;
      const bigChanceStrength =
        bigChancesMissed !== null
          ? strengthAbove(bigChancesMissed, THRESHOLDS.bigChancesMissed.high)
          : 0;
      pushCandidate({
        type: 'con',
        id: 'fwd-finishing-risk',
        group: 'finishing',
        strength: Math.max(poorAccuracyStrength, bigChanceStrength),
        title: psy('prosCons.shotPoor.title', 'Finalizzazione da rifinire'),
        description: psy(
          'prosCons.shotPoor.desc',
          'Arriva al tiro, ma l’ultimo gesto non lo premia ancora con continuità.',
        ),
        evidence:
          bigChanceStrength >= poorAccuracyStrength
            ? psy(
                'prosCons.shotPoor.evidenceBigChances',
                `${formatNumber(bigChancesMissed, 2)} big chance fallite di media`,
              )
            : psy(
                'prosCons.shotPoor.evidenceAccuracy',
                `${formatPercent(shotAccuracy !== null ? shotAccuracy * 100 : null)} di tiri nello specchio su ${formatNumber(shotsTotal)} conclusioni medie`,
              ),
        reliabilityMultiplier: volumeFactor(
          shotsTotal ?? bigChancesMissed,
          THRESHOLDS.volume.shots,
        ),
      });
    }
  }

  if (role !== 'GK') {
    if (
      canUseStandardMatches &&
      passAccuracy !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      passAccuracy <= THRESHOLDS.passingAccuracy.low
    ) {
      pushCandidate({
        type: 'con',
        id: `passing-risk-${role.toLowerCase()}`,
        group: 'passing',
        strength: strengthBelow(passAccuracy, THRESHOLDS.passingAccuracy.low),
        title: psy('prosCons.inaccurate.title', 'Impreciso nel palleggio'),
        description: psy(
          'prosCons.inaccurate.desc',
          'Quando il volume sale, la giocata perde pulizia e continuità.',
        ),
        evidence: psy(
          'prosCons.inaccurate.evidence',
          `${formatPercent(passAccuracy)} su ${formatNumber(passes)} passaggi medi`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      ballSecurityIndex !== null &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      ballSecurityIndex >= THRESHOLDS.riskIndex.high &&
      ((dispossessed !== null && dispossessed >= THRESHOLDS.dispossessed.high) ||
        (possessionLost !== null && possessionLost >= THRESHOLDS.volume.passes * 0.55))
    ) {
      pushCandidate({
        type: 'con',
        id: `ball-security-${role.toLowerCase()}`,
        group: 'security',
        strength: clamp(
          Math.max(
            strengthAbove(ballSecurityIndex, THRESHOLDS.riskIndex.high),
            dispossessed !== null ? strengthAbove(dispossessed, THRESHOLDS.dispossessed.high) : 0,
          ),
          0,
          1,
        ),
        title: psy('prosCons.ballSecurity.title', 'Gestione palla fragile'),
        description: psy(
          'prosCons.ballSecurity.desc',
          'Se forzato a giocare tanto, lascia troppi palloni per strada.',
        ),
        evidence: psy(
          'prosCons.ballSecurity.evidence',
          `${formatNumber((possessionLost ?? 0) + (dispossessed ?? 0))} perdite/dispossess medi su ${formatNumber(passes)} passaggi`,
        ),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (canUseStandardMatches && fouls !== null && fouls >= THRESHOLDS.fouls.high) {
      pushCandidate({
        type: 'con',
        id: `discipline-fouls-${role.toLowerCase()}`,
        group: 'discipline',
        strength: strengthAbove(fouls, THRESHOLDS.fouls.high),
        title: psy('prosCons.fouls.title', 'Falloso'),
        description: psy(
          'prosCons.fouls.desc',
          'Arriva spesso in ritardo e concede troppe interruzioni evitabili.',
        ),
        evidence: psy('prosCons.fouls.evidence', `${formatNumber(fouls)} falli commessi di media`),
      });
    }
  }

  if (
    role !== 'GK' &&
    canUseStandardMatches &&
    fouls !== null &&
    fouls <= THRESHOLDS.fouls.low &&
    cardsPerMatch !== null &&
    cardsPerMatch <= THRESHOLDS.cardsPerMatch.low &&
    ((tackles ?? 0) >= THRESHOLDS.volume.tackles || (totalDuels ?? 0) >= THRESHOLDS.volume.duels)
  ) {
    pushCandidate({
      type: 'pro',
      id: `discipline-clean-${role.toLowerCase()}`,
      group: 'discipline',
      strength: strengthBelow(fouls, THRESHOLDS.fouls.low),
      title: psy('prosCons.clean.title', 'Pulito'),
      description: psy(
        'prosCons.clean.desc',
        'Tiene intensità senza regalare troppi falli o cartellini.',
      ),
      evidence: psy(
        'prosCons.clean.evidence',
        `${formatNumber(fouls)} falli medi e ${formatNumber(cardsPerMatch, 2)} cartellini per partita`,
      ),
    });
  }

  pushAvailability();
  pushInjuryRisk();

  const pickTop = (type: 'pro' | 'con') => {
    const filtered = candidates
      .filter((item) => item.type === type)
      .sort((a, b) => b.score - a.score);

    const selected: Candidate[] = [];
    const usedGroups = new Set<string>();
    for (const item of filtered) {
      if (usedGroups.has(item.group)) continue;
      usedGroups.add(item.group);
      selected.push(item);
      if (selected.length >= 3) break;
    }

    return selected.map(
      ({ type: _type, reliability: _reliability, score: _score, strength: _strength, ...item }) =>
        item,
    );
  };

  const pros = pickTop('pro');
  const cons = pickTop('con');

  return {
    pros,
    cons,
    meta: {
      matches,
      minutesAvg: minutes,
      ...(pros.length === 0 && cons.length === 0
        ? ({ emptyReason: 'no_signal' } satisfies Pick<ProsCons['meta'], 'emptyReason'>)
        : {}),
    },
  };
}
