// File: src/modules/player/synopsis/hooks/useProsCons.ts
// Descrizione: Genera elenco di pro/contro in base alle statistiche generali.
// Responsabilità: Calcolare messaggi localizzati, robusti e filtrati per affidabilità.
// Utilizzo: Usato da usePlayerSynopsis e renderizzato da ProsCons.
/* eslint-disable */

import { psy } from '../i18n/register';

import { THRESHOLDS } from '../constants/thresholds';
import type { GeneralStats } from '../services/schemas';

export type ProConItem = { id: string; title: string; description: string };
export type ProsCons = { pros: ProConItem[]; cons: ProConItem[] };

type RoleKey = 'GK' | 'DEF' | 'MID' | 'FWD';

type Candidate = {
  type: 'pro' | 'con';
  id: string;
  title: string;
  description: string;
  strength: number;
  reliability: number;
  group: string;
  score: number;
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const toNumber = (value: unknown): number | null => (isNumber(value) ? value : null);

const ratio = (num: number | null, den: number | null): number | null =>
  num !== null && den !== null && den > 0 ? num / den : null;

const strengthAbove = (value: number, threshold: number) =>
  clamp((value - threshold) / Math.max(threshold * 0.5, 0.01), 0, 1);

const strengthBelow = (value: number, threshold: number) =>
  clamp((threshold - value) / Math.max(threshold * 0.5, 0.01), 0, 1);

const ROLE_BONUS: Record<RoleKey, Record<string, number>> = {
  GK: { availability: 0.1 },
  DEF: { defense: 0.2, tackles: 0.2, aerial: 0.2, duels: 0.15 },
  MID: { passing: 0.2, creation: 0.15, defense: 0.1 },
  FWD: { finishing: 0.2, creation: 0.15, dribble: 0.15 },
};

const computeReliability = (matches: number, minutes: number | null) => {
  let rel = clamp(matches / 12, 0, 1);
  if (minutes !== null) {
    if (minutes >= 60) rel += 0.1;
    if (minutes < THRESHOLDS.base.minMinutes) rel -= 0.2;
  }
  return clamp(rel, 0, 1);
};

export function useProsCons(
  stats: GeneralStats | null,
  opts?: { isGoalkeeper?: boolean; sidelinedCount?: number; role?: RoleKey },
): ProsCons {
  if (!stats) return { pros: [], cons: [] };

  const matches = isNumber(stats.matches_played) ? stats.matches_played : 0;
  const minutes = toNumber(stats.minutes_played_avg);

  if (
    matches < THRESHOLDS.base.minMatches ||
    minutes === null ||
    minutes < THRESHOLDS.base.minMinutes
  ) {
    return { pros: [], cons: [] };
  }

  const baseReliability = computeReliability(matches, minutes);
  const minReliability = THRESHOLDS.reliability.min;
  const role = opts?.role;

  const goalsAvg = toNumber(stats.goals_avg);
  const assistsAvg = toNumber(stats.assists_avg);
  const shotsTotal = toNumber(stats.shots_total_avg);
  const shotsOnTarget = toNumber(stats.shots_on_target_avg);
  const shotsOffTarget = toNumber(stats.shots_off_target_avg);
  const keyPasses = toNumber(stats.key_passes_avg);
  const passes = toNumber(stats.passes_avg);
  const passAccuracy = toNumber(stats.accurate_passes_percentage_avg);
  const passesFinalThird = toNumber(stats.passes_in_final_third_avg);
  const dribbleAttempts = toNumber(stats.dribble_attempts_avg);
  const dribbles = toNumber(stats.successful_dribbles_avg);
  const interceptions = toNumber(stats.interceptions_avg);
  const tackles = toNumber(stats.tackles_avg);
  const tacklesWon = toNumber(stats.tackles_won_avg);
  const duelsWon = toNumber(stats.duels_won_avg);
  const duelsLost = toNumber(stats.duels_lost_avg);
  const totalDuels = toNumber(stats.total_duels_avg);
  const aerialWon = toNumber(stats.aerials_won_avg);
  const aerialLost = toNumber(stats.aerials_lost_avg);
  const fouls = toNumber(stats.fouls_avg);
  const foulsDrawn = toNumber(stats.fouls_drawn_avg);
  const dribbledPast = toNumber(stats.dribbled_past_avg);
  const clearances = toNumber(stats.clearances_avg);
  const longBalls = toNumber(stats.long_balls_avg);
  const longBallsWon = toNumber(stats.long_balls_won_avg);
  const backwardPasses = toNumber(stats.backward_passes_avg);
  const possessionLost = toNumber(stats.possession_lost_avg);
  const recoveries = toNumber(stats.ball_recovery_avg);
  const yellowCards = isNumber(stats.total_yellow_cards) ? stats.total_yellow_cards : null;
  const redCards = isNumber(stats.total_red_cards) ? stats.total_red_cards : null;

  const totalDuelsVal =
    totalDuels ?? (duelsWon !== null && duelsLost !== null ? duelsWon + duelsLost : null);
  const totalAerialsVal = aerialWon !== null && aerialLost !== null ? aerialWon + aerialLost : null;

  const shotAccuracy = ratio(
    shotsOnTarget,
    shotsOnTarget !== null && shotsOffTarget !== null ? shotsOnTarget + shotsOffTarget : shotsTotal,
  );
  const goalConversion = ratio(goalsAvg, shotsTotal);
  const dribbleSuccessRate = ratio(dribbles, dribbleAttempts);
  const duelWinRate = ratio(duelsWon, totalDuelsVal);
  const aerialWinRate = ratio(aerialWon, totalAerialsVal);
  const tackleSuccessRate = ratio(tacklesWon, tackles);
  const longBallSuccessRate = ratio(longBallsWon, longBalls);
  const backwardRate = ratio(backwardPasses, passes);
  const finalThirdRate = ratio(passesFinalThird, passes);
  const riskIndex =
    passes !== null && possessionLost !== null ? possessionLost / (passes + 1) : null;
  const cardsPerMatch =
    matches > 0 && (yellowCards !== null || redCards !== null)
      ? ((yellowCards ?? 0) + (redCards ?? 0) * 2) / matches
      : null;

  const candidates: Candidate[] = [];

  const pushCandidate = (candidate: {
    type: 'pro' | 'con';
    id: string;
    title: string;
    description: string;
    strength: number;
    group: string;
    reliabilityMultiplier?: number;
  }) => {
    if (candidate.strength <= 0) return;
    const rel = clamp(baseReliability * (candidate.reliabilityMultiplier ?? 1), 0, 1);
    if (rel < minReliability) return;
    const roleBonus = role ? (ROLE_BONUS[role]?.[candidate.group] ?? 0) : 0;
    const score = candidate.strength * rel * (1 + roleBonus);
    candidates.push({
      ...candidate,
      reliability: rel,
      score,
    });
  };

  const volumeFactor = (value: number | null, min: number) =>
    value !== null ? clamp(value / Math.max(min, 0.01), 0, 1) : 0;

  const canUseStandardMatches = matches >= THRESHOLDS.matches.standard;
  const canUseExtendedMatches = matches >= THRESHOLDS.matches.extended;

  if (!opts?.isGoalkeeper) {
    if (canUseStandardMatches && goalsAvg !== null && goalsAvg >= THRESHOLDS.goals.high) {
      pushCandidate({
        type: 'pro',
        id: 'finalizzatore',
        group: 'finishing',
        strength: strengthAbove(goalsAvg, THRESHOLDS.goals.high),
        title: psy('prosCons.finalizzatore.title', 'Finalizzatore'),
        description: psy('prosCons.finalizzatore.desc', 'Segna con continuità.'),
      });
    }

    if (canUseStandardMatches) {
      const assistsStrength =
        assistsAvg !== null ? strengthAbove(assistsAvg, THRESHOLDS.assists.high) : 0;
      const keyPassStrength =
        keyPasses !== null ? strengthAbove(keyPasses, THRESHOLDS.keyPasses.high) : 0;
      const creatorStrength = clamp((assistsStrength + keyPassStrength) / 2, 0, 1);
      if (creatorStrength > 0) {
        pushCandidate({
          type: 'pro',
          id: 'creatore',
          group: 'creation',
          strength: creatorStrength,
          title: psy('prosCons.creatore.title', 'Creatore'),
          description: psy('prosCons.creatore.desc', 'Produce occasioni e assist.'),
        });
      }
    }

    if (
      canUseStandardMatches &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      finalThirdRate !== null &&
      finalThirdRate >= THRESHOLDS.finalThirdRate.high
    ) {
      pushCandidate({
        type: 'pro',
        id: 'regista-ultimo-terzo',
        group: 'creation',
        strength: strengthAbove(finalThirdRate, THRESHOLDS.finalThirdRate.high),
        title: psy('prosCons.finalThird.title', 'Regista nell’ultimo terzo'),
        description: psy('prosCons.finalThird.desc', 'Muove spesso il pallone in zone pericolose.'),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (canUseStandardMatches && shotsTotal !== null && shotsTotal >= THRESHOLDS.volume.shotsHigh) {
      pushCandidate({
        type: 'pro',
        id: 'tira-tanto',
        group: 'finishing',
        strength: strengthAbove(shotsTotal, THRESHOLDS.volume.shotsHigh),
        title: psy('prosCons.highShots.title', 'Alta frequenza di tiro'),
        description: psy('prosCons.highShots.desc', 'Cerca spesso la conclusione.'),
        reliabilityMultiplier: volumeFactor(shotsTotal, THRESHOLDS.volume.shots),
      });
    }

    if (
      canUseStandardMatches &&
      shotAccuracy !== null &&
      shotsTotal !== null &&
      shotsTotal >= THRESHOLDS.volume.shots &&
      shotAccuracy >= THRESHOLDS.shotAccuracy.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'preciso-tiro',
        group: 'finishing',
        strength: strengthAbove(shotAccuracy, THRESHOLDS.shotAccuracy.good),
        title: psy('prosCons.shotAccurate.title', 'Tiro preciso'),
        description: psy('prosCons.shotAccurate.desc', 'Alta % di conclusioni nello specchio.'),
        reliabilityMultiplier: volumeFactor(shotsTotal, THRESHOLDS.volume.shots),
      });
    }

    if (
      canUseStandardMatches &&
      goalConversion !== null &&
      shotsTotal !== null &&
      shotsTotal >= THRESHOLDS.volume.shots &&
      goalConversion >= THRESHOLDS.conversion.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'cinico',
        group: 'finishing',
        strength: strengthAbove(goalConversion, THRESHOLDS.conversion.good),
        title: psy('prosCons.clinical.title', 'Cinico'),
        description: psy('prosCons.clinical.desc', 'Converte bene le occasioni in gol.'),
        reliabilityMultiplier: volumeFactor(shotsTotal, THRESHOLDS.volume.shots),
      });
    }

    if (
      canUseStandardMatches &&
      dribbleSuccessRate !== null &&
      dribbleAttempts !== null &&
      dribbleAttempts >= THRESHOLDS.volume.dribbles &&
      dribbleSuccessRate >= THRESHOLDS.dribbleSuccess.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'dribblatore',
        group: 'dribble',
        strength: strengthAbove(dribbleSuccessRate, THRESHOLDS.dribbleSuccess.good),
        title: psy('prosCons.dribbler.title', 'Dribbling efficace'),
        description: psy('prosCons.dribbler.desc', 'Salta l’uomo con continuità.'),
        reliabilityMultiplier: volumeFactor(dribbleAttempts, THRESHOLDS.volume.dribbles),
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
        id: 'affidabile-palleggio',
        group: 'passing',
        strength: strengthAbove(passAccuracy, THRESHOLDS.passingAccuracy.good),
        title: psy('prosCons.safePasser.title', 'Affidabile nel possesso'),
        description: psy('prosCons.safePasser.desc', 'Alta precisione e buon volume di passaggi.'),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      longBallSuccessRate !== null &&
      longBalls !== null &&
      longBalls >= THRESHOLDS.volume.longBalls &&
      longBallSuccessRate >= THRESHOLDS.longBallSuccess.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'lanciatore',
        group: 'passing',
        strength: strengthAbove(longBallSuccessRate, THRESHOLDS.longBallSuccess.good),
        title: psy('prosCons.longBall.title', 'Lanciatore'),
        description: psy('prosCons.longBall.desc', 'Buoni lanci lunghi completati.'),
        reliabilityMultiplier: volumeFactor(longBalls, THRESHOLDS.volume.longBalls),
      });
    }

    if (
      canUseStandardMatches &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      finalThirdRate !== null &&
      backwardRate !== null &&
      finalThirdRate >= THRESHOLDS.finalThirdRate.high &&
      backwardRate <= THRESHOLDS.backwardRate.low
    ) {
      pushCandidate({
        type: 'pro',
        id: 'verticale',
        group: 'creation',
        strength: strengthAbove(finalThirdRate, THRESHOLDS.finalThirdRate.high),
        title: psy('prosCons.vertical.title', 'Verticale'),
        description: psy('prosCons.vertical.desc', 'Tende a far avanzare l’azione.'),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (canUseStandardMatches && recoveries !== null && recoveries >= THRESHOLDS.recoveries.high) {
      pushCandidate({
        type: 'pro',
        id: 'recuperatore',
        group: 'defense',
        strength: strengthAbove(recoveries, THRESHOLDS.recoveries.high),
        title: psy('prosCons.recovery.title', 'Recuperatore'),
        description: psy('prosCons.recovery.desc', 'Molti palloni riconquistati.'),
      });
    }

    if (
      canUseStandardMatches &&
      interceptions !== null &&
      interceptions >= THRESHOLDS.interceptions.high
    ) {
      pushCandidate({
        type: 'pro',
        id: 'intercettatore',
        group: 'defense',
        strength: strengthAbove(interceptions, THRESHOLDS.interceptions.high),
        title: psy('prosCons.interceptions.title', 'Intercetti'),
        description: psy('prosCons.interceptions.desc', 'Legge bene le linee di passaggio.'),
      });
    }

    if (
      canUseStandardMatches &&
      tackleSuccessRate !== null &&
      tackles !== null &&
      tackles >= THRESHOLDS.volume.tackles &&
      tackleSuccessRate >= THRESHOLDS.tackleSuccess.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'tackler',
        group: 'tackles',
        strength: strengthAbove(tackleSuccessRate, THRESHOLDS.tackleSuccess.good),
        title: psy('prosCons.tackler.title', 'Contrasti efficaci'),
        description: psy('prosCons.tackler.desc', 'Alta % di tackle vinti.'),
        reliabilityMultiplier: volumeFactor(tackles, THRESHOLDS.volume.tackles),
      });
    }

    if (
      canUseStandardMatches &&
      duelWinRate !== null &&
      totalDuelsVal !== null &&
      totalDuelsVal >= THRESHOLDS.volume.duels &&
      duelWinRate >= THRESHOLDS.duelWin.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'duelli',
        group: 'duels',
        strength: strengthAbove(duelWinRate, THRESHOLDS.duelWin.good),
        title: psy('prosCons.duels.title', 'Forte nei duelli'),
        description: psy('prosCons.duels.desc', 'Vince spesso i contrasti.'),
        reliabilityMultiplier: volumeFactor(totalDuelsVal, THRESHOLDS.volume.duels),
      });
    }

    if (
      canUseStandardMatches &&
      aerialWinRate !== null &&
      totalAerialsVal !== null &&
      totalAerialsVal >= THRESHOLDS.volume.aerials &&
      aerialWinRate >= THRESHOLDS.aerialWin.good
    ) {
      pushCandidate({
        type: 'pro',
        id: 'aerei',
        group: 'aerial',
        strength: strengthAbove(aerialWinRate, THRESHOLDS.aerialWin.good),
        title: psy('prosCons.aerials.title', 'Dominante nel gioco aereo'),
        description: psy('prosCons.aerials.desc', 'Vince molti duelli aerei.'),
        reliabilityMultiplier: volumeFactor(totalAerialsVal, THRESHOLDS.volume.aerials),
      });
    }

    if (canUseStandardMatches && clearances !== null && clearances >= THRESHOLDS.clearances.high) {
      pushCandidate({
        type: 'pro',
        id: 'muro',
        group: 'defense',
        strength: strengthAbove(clearances, THRESHOLDS.clearances.high),
        title: psy('prosCons.clearances.title', 'Muro difensivo'),
        description: psy('prosCons.clearances.desc', 'Tanti interventi di alleggerimento.'),
      });
    }

    if (
      canUseStandardMatches &&
      fouls !== null &&
      fouls <= THRESHOLDS.fouls.low &&
      (tackles !== null || totalDuelsVal !== null)
    ) {
      const defensiveVolume =
        (tackles ?? 0) >= THRESHOLDS.volume.tackles ||
        (totalDuelsVal ?? 0) >= THRESHOLDS.volume.duels;
      const cardsOk = cardsPerMatch === null || cardsPerMatch <= THRESHOLDS.cardsPerMatch.low;
      if (defensiveVolume && cardsOk) {
        const disciplineStrength = strengthBelow(fouls, THRESHOLDS.fouls.low);
        pushCandidate({
          type: 'pro',
          id: 'pulito',
          group: 'discipline',
          strength: disciplineStrength,
          title: psy('prosCons.clean.title', 'Pulito'),
          description: psy('prosCons.clean.desc', 'Difende senza fare troppi falli.'),
        });
      }
    }

    if (canUseExtendedMatches && minutes !== null && minutes >= THRESHOLDS.minutes.stakanovista) {
      pushCandidate({
        type: 'pro',
        id: 'stakanovista',
        group: 'availability',
        strength: strengthAbove(minutes, THRESHOLDS.minutes.stakanovista),
        title: psy('prosCons.workhorse.title', 'Stakanovista'),
        description: psy('prosCons.workhorse.desc', 'Gioca molti minuti a partita.'),
      });
    }

    if (canUseStandardMatches && possessionLost !== null && recoveries !== null) {
      if (recoveries > possessionLost) {
        pushCandidate({
          type: 'pro',
          id: 'solido',
          group: 'possession',
          strength: strengthAbove(recoveries - possessionLost, 0.5),
          title: psy('prosCons.solid.title', 'Solido'),
          description: psy('prosCons.solid.desc', 'Recupera più palloni di quanti ne perda.'),
        });
      }
    }
  }

  if (!opts?.isGoalkeeper) {
    if (
      canUseStandardMatches &&
      possessionLost !== null &&
      recoveries !== null &&
      possessionLost > recoveries
    ) {
      pushCandidate({
        type: 'con',
        id: 'imprudente',
        group: 'possession',
        strength: strengthAbove(possessionLost - recoveries, 0.5),
        title: psy('prosCons.imprudent.title', 'Imprudente'),
        description: psy('prosCons.imprudent.desc', 'Perde più palloni di quanti ne recuperi.'),
      });
    }

    if (canUseStandardMatches && riskIndex !== null && riskIndex >= THRESHOLDS.riskIndex.high) {
      pushCandidate({
        type: 'con',
        id: 'rischioso',
        group: 'possession',
        strength: strengthAbove(riskIndex, THRESHOLDS.riskIndex.high),
        title: psy('prosCons.risky.title', 'Rischioso'),
        description: psy('prosCons.risky.desc', 'Perde spesso il possesso.'),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      passes !== null &&
      passes >= THRESHOLDS.volume.passes &&
      backwardRate !== null &&
      backwardRate >= THRESHOLDS.backwardRate.high &&
      (keyPasses === null || keyPasses <= THRESHOLDS.keyPasses.low)
    ) {
      pushCandidate({
        type: 'con',
        id: 'sterile',
        group: 'passing',
        strength: strengthAbove(backwardRate, THRESHOLDS.backwardRate.high),
        title: psy('prosCons.sterile.title', 'Gioco sterile'),
        description: psy('prosCons.sterile.desc', 'Tanti passaggi all’indietro, poca creazione.'),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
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
        id: 'impreciso',
        group: 'passing',
        strength: strengthBelow(passAccuracy, THRESHOLDS.passingAccuracy.low),
        title: psy('prosCons.inaccurate.title', 'Impreciso nel palleggio'),
        description: psy('prosCons.inaccurate.desc', 'Precisione passaggi sotto media.'),
        reliabilityMultiplier: volumeFactor(passes, THRESHOLDS.volume.passes),
      });
    }

    if (
      canUseStandardMatches &&
      shotAccuracy !== null &&
      shotsTotal !== null &&
      shotsTotal >= THRESHOLDS.volume.shots &&
      shotAccuracy <= THRESHOLDS.shotAccuracy.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'mira',
        group: 'finishing',
        strength: strengthBelow(shotAccuracy, THRESHOLDS.shotAccuracy.low),
        title: psy('prosCons.shotPoor.title', 'Mira da rivedere'),
        description: psy('prosCons.shotPoor.desc', 'Bassa % di conclusioni nello specchio.'),
        reliabilityMultiplier: volumeFactor(shotsTotal, THRESHOLDS.volume.shots),
      });
    }

    if (
      canUseStandardMatches &&
      (role === 'FWD' || role === 'MID') &&
      goalsAvg !== null &&
      assistsAvg !== null &&
      keyPasses !== null &&
      goalsAvg <= 0.1 &&
      assistsAvg <= 0.1 &&
      keyPasses <= THRESHOLDS.keyPasses.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'poca-produzione',
        group: 'creation',
        strength: strengthBelow(keyPasses, THRESHOLDS.keyPasses.low),
        title: psy('prosCons.lowOutput.title', 'Poca produzione offensiva'),
        description: psy('prosCons.lowOutput.desc', 'Pochi gol, assist e occasioni create.'),
      });
    }

    if (
      canUseStandardMatches &&
      dribbleSuccessRate !== null &&
      dribbleAttempts !== null &&
      dribbleAttempts >= THRESHOLDS.volume.dribbles &&
      dribbleSuccessRate <= THRESHOLDS.dribbleSuccess.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'dribble-inefficace',
        group: 'dribble',
        strength: strengthBelow(dribbleSuccessRate, THRESHOLDS.dribbleSuccess.low),
        title: psy('prosCons.dribblePoor.title', 'Dribbling poco efficace'),
        description: psy('prosCons.dribblePoor.desc', 'Bassa % di riuscita.'),
        reliabilityMultiplier: volumeFactor(dribbleAttempts, THRESHOLDS.volume.dribbles),
      });
    }

    if (
      canUseStandardMatches &&
      dribbledPast !== null &&
      dribbledPast >= THRESHOLDS.dribbledPast.high
    ) {
      pushCandidate({
        type: 'con',
        id: 'saltato',
        group: 'onevone',
        strength: strengthAbove(dribbledPast, THRESHOLDS.dribbledPast.high),
        title: psy('prosCons.dribbledPast.title', 'Saltato spesso'),
        description: psy('prosCons.dribbledPast.desc', 'Soffre l’uno contro uno.'),
      });
    }

    if (
      canUseStandardMatches &&
      tackleSuccessRate !== null &&
      tackles !== null &&
      tackles >= THRESHOLDS.volume.tackles &&
      tackleSuccessRate <= THRESHOLDS.tackleSuccess.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'tackle-inefficace',
        group: 'tackles',
        strength: strengthBelow(tackleSuccessRate, THRESHOLDS.tackleSuccess.low),
        title: psy('prosCons.tacklesPoor.title', 'Contrasti poco efficaci'),
        description: psy('prosCons.tacklesPoor.desc', 'Bassa % di tackle vinti.'),
        reliabilityMultiplier: volumeFactor(tackles, THRESHOLDS.volume.tackles),
      });
    }

    if (
      canUseStandardMatches &&
      duelWinRate !== null &&
      totalDuelsVal !== null &&
      totalDuelsVal >= THRESHOLDS.volume.duels &&
      duelWinRate <= THRESHOLDS.duelWin.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'duelli-deboli',
        group: 'duels',
        strength: strengthBelow(duelWinRate, THRESHOLDS.duelWin.low),
        title: psy('prosCons.duelsPoor.title', 'Soffre nei duelli'),
        description: psy('prosCons.duelsPoor.desc', 'Perde molti contrasti.'),
        reliabilityMultiplier: volumeFactor(totalDuelsVal, THRESHOLDS.volume.duels),
      });
    }

    if (
      canUseStandardMatches &&
      aerialWinRate !== null &&
      totalAerialsVal !== null &&
      totalAerialsVal >= THRESHOLDS.volume.aerials &&
      aerialWinRate <= THRESHOLDS.aerialWin.low
    ) {
      pushCandidate({
        type: 'con',
        id: 'aerei-deboli',
        group: 'aerial',
        strength: strengthBelow(aerialWinRate, THRESHOLDS.aerialWin.low),
        title: psy('prosCons.aerialsPoor.title', 'Soffre nel gioco aereo'),
        description: psy('prosCons.aerialsPoor.desc', 'Bassa % di duelli aerei vinti.'),
        reliabilityMultiplier: volumeFactor(totalAerialsVal, THRESHOLDS.volume.aerials),
      });
    }

    if (canUseStandardMatches && fouls !== null && fouls >= THRESHOLDS.fouls.high) {
      pushCandidate({
        type: 'con',
        id: 'falloso',
        group: 'discipline',
        strength: strengthAbove(fouls, THRESHOLDS.fouls.high),
        title: psy('prosCons.fouls.title', 'Falloso'),
        description: psy('prosCons.fouls.desc', 'Commette molti falli.'),
      });
    }

    if (
      canUseStandardMatches &&
      cardsPerMatch !== null &&
      cardsPerMatch >= THRESHOLDS.cardsPerMatch.high
    ) {
      pushCandidate({
        type: 'con',
        id: 'indisciplinato',
        group: 'discipline',
        strength: strengthAbove(cardsPerMatch, THRESHOLDS.cardsPerMatch.high),
        title: psy('prosCons.cards.title', 'Indisciplinato'),
        description: psy('prosCons.cards.desc', 'Molti cartellini in rapporto alle presenze.'),
      });
    }
  }

  if ((opts?.sidelinedCount ?? 0) > THRESHOLDS.sidelined.highCount) {
    pushCandidate({
      type: 'con',
      id: 'infortunato',
      group: 'availability',
      strength: strengthAbove(opts?.sidelinedCount ?? 0, THRESHOLDS.sidelined.highCount),
      title: psy('prosCons.injured.title', 'Infortunato'),
      description: psy('prosCons.injured.desc', 'Molti stop per infortunio.'),
    });
  }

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

    return selected.map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
    }));
  };

  return {
    pros: pickTop('pro'),
    cons: pickTop('con'),
  };
}
