// File: src/modules/match/upcoming/headtohead/utils/goalTiming.ts
// Descrizione: Sintesi di quando si sbloccano gli scontri diretti.
// Responsabilità: Primo gol, chi sblocca, 0-0 all intervallo, distribuzione per fasce e copertura.
// Utilizzo: Usato dalla sola vista classica. Funzione pura.

import type { HeadToHeadModel } from '../types/domain';

import { orientMeeting } from './orient';

export type GoalTimingBand = {
  from: number;
  to: number;
  goals: number;
  /** Quota sui gol coperti, 0..1. */
  share: number;
};

export type GoalTimingSummary = {
  /** Sfide con eventi gol disponibili. */
  covered: number;
  /** Sfide totali. */
  total: number;
  /** Minuto medio di apertura, arrotondato. Null se nessuna sfida coperta ha gol. */
  firstGoalMinute: number | null;
  openedByHome: number;
  openedByAway: number;
  goallessHalfTime: number;
  /** Sfide con parziale disponibile, denominatore di goallessHalfTime. */
  goallessHalfTimeSample: number;
  bands: GoalTimingBand[];
  firstHalfGoals: number;
  secondHalfGoals: number;
};

const BAND_EDGES: ReadonlyArray<readonly [number, number]> = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
  [76, 90],
];

const bandIndexOf = (minute: number): number => {
  if (minute <= 15) return 0;
  if (minute <= 30) return 1;
  if (minute <= 45) return 2;
  if (minute <= 60) return 3;
  if (minute <= 75) return 4;
  return 5;
};

export function computeGoalTiming(model: HeadToHeadModel): GoalTimingSummary {
  const oriented = model.meetings.map((meeting) => orientMeeting(meeting, model.orientation));

  const counts = [0, 0, 0, 0, 0, 0];
  const firstGoalMinutes: number[] = [];
  let covered = 0;
  let openedByHome = 0;
  let openedByAway = 0;
  let firstHalfGoals = 0;
  let secondHalfGoals = 0;
  let goallessHalfTime = 0;
  let goallessHalfTimeSample = 0;

  for (const meeting of oriented) {
    if (meeting.htGoalsTotal !== null) {
      goallessHalfTimeSample += 1;
      if (meeting.htGoalsTotal === 0) goallessHalfTime += 1;
    }

    const goals = meeting.goals;
    if (goals === null) continue;
    covered += 1;
    if (goals.length === 0) continue;

    const sorted = [...goals].sort((a, b) => a.minute - b.minute);
    const opener = sorted[0];
    if (opener) {
      firstGoalMinutes.push(opener.minute);
      if (opener.isFor) openedByHome += 1;
      else openedByAway += 1;
    }

    for (const goal of sorted) {
      counts[bandIndexOf(goal.minute)] += 1;
      if (goal.minute <= 45) firstHalfGoals += 1;
      else secondHalfGoals += 1;
    }
  }

  const totalGoals = counts.reduce((acc, value) => acc + value, 0);

  return {
    covered,
    total: model.meetings.length,
    firstGoalMinute:
      firstGoalMinutes.length === 0
        ? null
        : Math.round(
            firstGoalMinutes.reduce((acc, minute) => acc + minute, 0) / firstGoalMinutes.length,
          ),
    openedByHome,
    openedByAway,
    goallessHalfTime,
    goallessHalfTimeSample,
    bands: BAND_EDGES.map((edge, index) => ({
      from: edge[0],
      to: edge[1],
      goals: counts[index] ?? 0,
      share: totalGoals === 0 ? 0 : (counts[index] ?? 0) / totalGoals,
    })),
    firstHalfGoals,
    secondHalfGoals,
  };
}
