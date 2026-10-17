// File: src/modules/match/upcoming/headtohead/utils/summary.ts
// Descrizione: Sintesi di intestazione del testa a testa.
// Responsabilità: Bilancio, timeline, strisce aperte, filtro per campo e risultati ripetuti.
// Utilizzo: Consumata dall'intestazione in entrambe le famiglie di mercato. Funzione pura.

import type { HeadToHeadModel } from '../types/domain';

import { orientMeeting, type OrientedMeeting } from './orient';

/** Esito dal punto di vista della squadra che gioca in casa nella partita in arrivo. */
export type ResultDot = 'W' | 'D' | 'L';

export type H2HBalance = {
  homeWins: number;
  draws: number;
  awayWins: number;
  meetings: number;
  seasons: number;
};

export type StreakKind = 'homeWins' | 'awayWins' | 'homeUnbeaten' | 'noDraw';

export type Streak = {
  kind: StreakKind;
  length: number;
};

export type RepeatedScoreline = {
  /** Orientato sulla partita in arrivo, per esempio "2-0" a favore della squadra di casa. */
  scoreline: string;
  count: number;
  /** Date ISO delle sfide finite con questo punteggio, dalla più recente. */
  dates: string[];
};

export type H2HSummary = {
  balance: H2HBalance;
  /** Più recente per prima, al massimo otto. */
  timeline: ResultDot[];
  /** Fixture IDs allineati alla timeline, usati come identità stabile nel rendering. */
  timelineFixtureIds: number[];
  streaks: Streak[];
  repeatedScorelines: RepeatedScoreline[];
  /** Media 0..1 delle continuità disponibili. Null se nessuna. */
  continuityIndex: number | null;
};

const TIMELINE_CAP = 8;
const MIN_STREAK = 2;

export const dotOf = (meeting: OrientedMeeting): ResultDot => {
  if (meeting.goalsFor > meeting.goalsAgainst) return 'W';
  if (meeting.goalsFor < meeting.goalsAgainst) return 'L';
  return 'D';
};

/** Lunghezza della striscia aperta dall'inizio dell'array finche' il predicato regge. */
const leadingRun = (dots: ResultDot[], predicate: (dot: ResultDot) => boolean): number => {
  let run = 0;
  for (const dot of dots) {
    if (!predicate(dot)) break;
    run += 1;
  }
  return run;
};

/** Ordina dalla sfida più recente alla più vecchia. */
const byDateDesc = (a: OrientedMeeting, b: OrientedMeeting): number =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export function computeSummary(model: HeadToHeadModel): H2HSummary {
  const oriented = model.meetings
    .map((meeting) => orientMeeting(meeting, model.orientation))
    .sort(byDateDesc);

  const dots = oriented.map(dotOf);

  const balance: H2HBalance = {
    homeWins: dots.filter((dot) => dot === 'W').length,
    draws: dots.filter((dot) => dot === 'D').length,
    awayWins: dots.filter((dot) => dot === 'L').length,
    meetings: oriented.length,
    seasons: new Set(
      oriented.map((meeting) => meeting.seasonName).filter((name): name is string => Boolean(name)),
    ).size,
  };

  const streaks: Streak[] = [];
  const homeWinRun = leadingRun(dots, (dot) => dot === 'W');
  const awayWinRun = leadingRun(dots, (dot) => dot === 'L');
  const unbeatenRun = leadingRun(dots, (dot) => dot !== 'L');
  const noDrawRun = leadingRun(dots, (dot) => dot !== 'D');

  if (homeWinRun >= MIN_STREAK) streaks.push({ kind: 'homeWins', length: homeWinRun });
  if (awayWinRun >= MIN_STREAK) streaks.push({ kind: 'awayWins', length: awayWinRun });
  // Riportata solo se dice qualcosa in più del semplice homeWins: altrimenti ripeterebbe lo
  // stesso fatto con un altro nome.
  if (unbeatenRun >= MIN_STREAK && unbeatenRun > homeWinRun) {
    streaks.push({ kind: 'homeUnbeaten', length: unbeatenRun });
  }
  if (noDrawRun >= MIN_STREAK) streaks.push({ kind: 'noDraw', length: noDrawRun });

  const scorelineDates = new Map<string, string[]>();
  for (const meeting of oriented) {
    const key = `${meeting.goalsFor}-${meeting.goalsAgainst}`;
    const dates = scorelineDates.get(key);
    if (dates) dates.push(meeting.date);
    else scorelineDates.set(key, [meeting.date]);
  }

  const continuities = oriented
    .map((meeting) => meeting.continuity)
    .filter((value): value is number => value !== null);

  return {
    balance,
    timeline: dots.slice(0, TIMELINE_CAP),
    timelineFixtureIds: oriented.slice(0, TIMELINE_CAP).map((meeting) => meeting.fixtureId),
    streaks,
    repeatedScorelines: [...scorelineDates.entries()]
      .filter(([, dates]) => dates.length >= 2)
      .map(([scoreline, dates]) => ({ scoreline, count: dates.length, dates }))
      .sort((a, b) => b.count - a.count),
    continuityIndex:
      continuities.length === 0
        ? null
        : continuities.reduce((acc, value) => acc + value, 0) / continuities.length,
  };
}

/** Restringe le sfide a quelle giocate nello stadio della partita in arrivo. Le baseline restano intatte. */
export function filterByVenue(model: HeadToHeadModel, onlyUpcomingVenue: boolean): HeadToHeadModel {
  if (!onlyUpcomingVenue) return model;
  return {
    ...model,
    meetings: model.meetings.filter(
      (meeting) => meeting.homeTeamId === model.orientation.homeTeamId,
    ),
  };
}
