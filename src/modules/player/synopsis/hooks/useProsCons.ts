// File: src/modules/player/synopsis/hooks/useProsCons.ts
// Descrizione: Genera elenco di pro/contro in base alle statistiche dettagliate e overview.
// Responsabilità: Calcolare messaggi localizzati con soglie semplici e interpolazioni.
// Utilizzo: Usato da usePlayerSynopsis e renderizzato da ProsCons.
/* eslint-disable */

// Import helper/utilità
import { psy } from '../i18n/register';

import { THRESHOLDS } from '../constants/thresholds';
import type { DetailedStats, OverviewStats } from '../services/schemas';

export type ProConItem = { id: string; title: string; description: string };
export type ProsCons = { pros: ProConItem[]; cons: ProConItem[] };

export function useProsCons(
  detailed: DetailedStats | null,
  overview: OverviewStats | null,
  opts?: { isGoalkeeper?: boolean; sidelinedCount?: number; role?: 'GK' | 'DEF' | 'MID' | 'FWD' },
): ProsCons {
  // Calcolo diretto senza useMemo per compatibilità lint/parser
    if (!detailed || !overview) return { pros: [], cons: [] };

    const pros: ProConItem[] = [];
    const cons: ProConItem[] = [];

    const stats = detailed;
    const ov = overview;

    if (typeof stats.tackles_avg === 'number' && typeof stats.fouls_avg === 'number') {
      if (stats.tackles_avg > stats.fouls_avg) {
        pros.push({
          id: 'clean',
          title: psy('prosCons.clean.title', 'Pulito nei contrasti'),
          description: psy(
            'prosCons.clean.desc',
            'Tenta più contrasti ({{tackles}}) che falli ({{fouls}}).',
            {
              tackles: stats.tackles_avg.toFixed(2),
              fouls: stats.fouls_avg.toFixed(2),
            },
          ),
        });
      } else if (stats.fouls_avg > stats.tackles_avg) {
        cons.push({
          id: 'foul',
          title: psy('prosCons.foul.title', 'Troppi falli'),
          description: psy(
            'prosCons.foul.desc',
            'Commette più falli ({{fouls}}) che contrasti ({{tackles}}).',
            {
              fouls: stats.fouls_avg.toFixed(2),
              tackles: stats.tackles_avg.toFixed(2),
            },
          ),
        });
      }
    }

    if (typeof stats.duels_won_avg === 'number' && typeof stats.total_duels_avg === 'number') {
      const role = opts?.role;
      const roleThresh = role ? THRESHOLDS.byRole[role] : null;
      const goodRate = roleThresh?.duelsWinRateGood ?? 0.5;
      const lowRate = roleThresh?.duelsWinRateLow ?? 0.35;
      const winRate = stats.total_duels_avg > 0 ? stats.duels_won_avg / stats.total_duels_avg : 0;
      const loseRate = stats.total_duels_avg > 0 && typeof stats.duels_lost_avg === 'number'
        ? stats.duels_lost_avg / stats.total_duels_avg
        : 0;
      if (winRate >= goodRate) {
        pros.push({
          id: 'fighter',
          title: psy('prosCons.fighter.title', 'Guerriero nei duelli'),
          description: psy(
            'prosCons.fighter.desc',
            'Vince {{won}} su {{total}} duelli.',
            {
              won: stats.duels_won_avg.toFixed(2),
              total: stats.total_duels_avg.toFixed(2),
            },
          ),
        });
      } else if (loseRate >= lowRate) {
        cons.push({
          id: 'fragile',
          title: psy('prosCons.fragile.title', 'Fragile nei duelli'),
          description: psy(
            'prosCons.fragile.desc',
            'Perde {{lost}} su {{total}} duelli.',
            {
              lost: stats.duels_lost_avg.toFixed(2),
              total: stats.total_duels_avg.toFixed(2),
            },
          ),
        });
      }
    }

    if (
      typeof stats.aerials_won_avg === 'number' &&
      typeof stats.aerials_lost_avg === 'number'
    ) {
      const totalAerials = stats.aerials_won_avg + stats.aerials_lost_avg;
      if (stats.aerials_won_avg > totalAerials / 2) {
        pros.push({
          id: 'dominant',
          title: psy('prosCons.dominant.title', 'Dominante nei duelli aerei'),
          description: psy(
            'prosCons.dominant.desc',
            'Vince {{won}} su {{total}} duelli aerei.',
            {
              won: stats.aerials_won_avg.toFixed(2),
              total: totalAerials.toFixed(2),
            },
          ),
        });
      } else if (stats.aerials_lost_avg > totalAerials / 2) {
        cons.push({
          id: 'vulnerable',
          title: psy('prosCons.vulnerable.title', 'Vulnerabile nei duelli aerei'),
          description: psy(
            'prosCons.vulnerable.desc',
            'Perde {{lost}} su {{total}} duelli aerei.',
            {
              lost: stats.aerials_lost_avg.toFixed(2),
              total: totalAerials.toFixed(2),
            },
          ),
        });
      }
    }

    if (
      typeof stats.successful_dribbles_avg === 'number' &&
      typeof stats.dribble_attempts_avg === 'number' &&
      stats.dribble_attempts_avg > 0
    ) {
      const role = opts?.role;
      const roleThresh = role ? THRESHOLDS.byRole[role] : null;
      const successRate = stats.successful_dribbles_avg / stats.dribble_attempts_avg;
      const goodDribble = roleThresh?.dribbleSuccessGood ?? THRESHOLDS.dribble.successRateGood;
      if (successRate >= goodDribble) {
        pros.push({
          id: 'dribbler',
          title: psy('prosCons.dribbler.title', 'Dribblatore efficace'),
          description: psy(
            'prosCons.dribbler.desc',
            'Completa {{success}} dribbling su {{attempts}}.',
            {
              success: stats.successful_dribbles_avg.toFixed(2),
              attempts: stats.dribble_attempts_avg.toFixed(2),
            },
          ),
        });
      } else if (successRate < goodDribble) {
        const successPct = (successRate * 100).toFixed(1);
        cons.push({
          id: 'wasteful',
          title: psy('prosCons.wasteful.title', 'Dribbling poco efficaci'),
          description: psy(
            'prosCons.wasteful.desc',
            'Percentuale dribbling {{pct}}%.',
            { pct: successPct },
          ),
        });
      }
    }

    if (
      typeof ov.matches_played === 'number' &&
      typeof ov.goals_avg === 'number' &&
      ov.matches_played >= THRESHOLDS.goalAssist.minMatches &&
      ov.goals_avg > THRESHOLDS.goalAssist.goalsAvgHigh
    ) {
      pros.push({
        id: 'clinical',
        title: psy('prosCons.clinical.title', 'Finalizzatore'),
        description: psy(
          'prosCons.clinical.desc',
          'Media gol {{avg}}.',
          { avg: ov.goals_avg.toFixed(2) },
        ),
      });
    }
    if (
      typeof ov.matches_played === 'number' &&
      typeof ov.assists_avg === 'number' &&
      ov.matches_played >= THRESHOLDS.goalAssist.minMatches &&
      ov.assists_avg > THRESHOLDS.goalAssist.assistsAvgHigh
    ) {
      pros.push({
        id: 'generous',
        title: psy('prosCons.generous.title', 'Generoso negli assist'),
        description: psy(
          'prosCons.generous.desc',
          'Media assist {{avg}}.',
          { avg: ov.assists_avg.toFixed(2) },
        ),
      });
    }

    if (
      !opts?.isGoalkeeper &&
      typeof ov.matches_played === 'number' &&
      typeof ov.minutes_played_avg === 'number' &&
      ov.matches_played >= THRESHOLDS.minutes.minMatches &&
      ov.minutes_played_avg > THRESHOLDS.minutes.avgPerMatchHigh
    ) {
      pros.push({
        id: 'workhorse',
        title: psy('prosCons.workhorse.title', 'Instancabile'),
        description: psy(
          'prosCons.workhorse.desc',
          'Media {{minutes}} minuti/partita.',
          { minutes: ov.minutes_played_avg.toFixed(0) },
        ),
      });
    }

    if ((opts?.sidelinedCount ?? 0) > THRESHOLDS.sidelined.highCount) {
      cons.push({
        id: 'injured',
        title: psy('prosCons.injured.title', 'Spesso infortunato'),
        description: psy(
          'prosCons.injured.desc',
          'È spesso fermo in infermeria.',
        ),
      });
    }

    // Soglie per ruolo: se fornite, usiamo quelle; altrimenti fallback generico
    const role = opts?.role;
    const roleThresh = role ? THRESHOLDS.byRole[role] : null;
    const passingAccuracyGood = roleThresh?.passingAccuracyGood ?? THRESHOLDS.passing.accuracyGood;
    const passingAccuracyLow = roleThresh?.passingAccuracyLow ?? THRESHOLDS.passing.accuracyLow;
    const passingMinVolume = roleThresh?.minPassesVolume ?? THRESHOLDS.passing.minPassesVolume;

    if (
      typeof stats.accurate_passes_percentage_avg === 'number' &&
      typeof stats.passes_avg === 'number' &&
      stats.accurate_passes_percentage_avg > passingAccuracyGood &&
      stats.passes_avg > passingMinVolume
    ) {
      pros.push({
        id: 'playmaker',
        title: psy('prosCons.playmaker.title', 'Playmaker'),
        description: psy(
          'prosCons.playmaker.desc',
          'Precisione {{accuracy}}% su {{passes}} passaggi.',
          {
            accuracy: stats.accurate_passes_percentage_avg.toFixed(1),
            passes: stats.passes_avg.toFixed(0),
          },
        ),
      });
    }
    if (
      typeof stats.accurate_passes_percentage_avg === 'number' &&
      stats.accurate_passes_percentage_avg < passingAccuracyLow
    ) {
      cons.push({
        id: 'careless',
        title: psy('prosCons.careless.title', 'Impreciso nei passaggi'),
        description: psy(
          'prosCons.careless.desc',
          'Precisione {{accuracy}}% nei passaggi.',
          { accuracy: stats.accurate_passes_percentage_avg.toFixed(1) },
        ),
      });
    }

    if (
      typeof stats.ball_recovery_avg === 'number' &&
      typeof stats.possession_lost_avg === 'number'
    ) {
      const role = opts?.role;
      const roleThresh = role ? THRESHOLDS.byRole[role] : null;
      const deltaGood = roleThresh?.recoveryVsLossDeltaGood ?? 0.5;
      if (stats.ball_recovery_avg - stats.possession_lost_avg >= deltaGood) {
      pros.push({
        id: 'solid',
        title: psy('prosCons.solid.title', 'Solido nel recupero'),
        description: psy(
          'prosCons.solid.desc',
          'Recuperi {{recovery}} > perdite {{losses}}.',
          {
            recovery: stats.ball_recovery_avg.toFixed(2),
            losses: stats.possession_lost_avg.toFixed(2),
          },
        ),
      });
      } else if (stats.possession_lost_avg > stats.ball_recovery_avg) {
      cons.push({
        id: 'reckless',
        title: psy('prosCons.reckless.title', 'Perde troppi palloni'),
        description: psy(
          'prosCons.reckless.desc',
          'Perdite {{losses}} > recuperi {{recovery}}.',
          {
            losses: stats.possession_lost_avg.toFixed(2),
            recovery: stats.ball_recovery_avg.toFixed(2),
          },
        ),
      });
    }

    }

    // Fouls: penalizza se oltre soglia per ruolo
    if (typeof stats.fouls_avg === 'number') {
      const role = opts?.role;
      const roleThresh = role ? THRESHOLDS.byRole[role] : null;
      const foulsHigh = roleThresh?.foulsPerMatchHigh ?? 1.5;
      if (stats.fouls_avg >= foulsHigh) {
        cons.push({
          id: 'too-many-fouls',
          title: psy('prosCons.tooManyFouls.title', 'Troppi falli'),
          description: psy(
            'prosCons.tooManyFouls.desc',
            'Falli a partita {{fouls}} oltre la soglia.',
            { fouls: stats.fouls_avg.toFixed(2) },
          ),
        });
      }
    }

    // Dedup per title (stabiliamo l'output più leggibile)
    const dedup = (items: ProConItem[]) => {
      const seen = new Set<string>();
      const out: ProConItem[] = [];
      for (const it of items) {
        if (!seen.has(it.title)) {
          seen.add(it.title);
          out.push(it);
        }
      }
      return out;
    };

    return { pros: dedup(pros), cons: dedup(cons) };
}
