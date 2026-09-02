// File: src/modules/match/upcoming/headtohead/utils/orient.ts
// Descrizione: Normalizza una sfida diretta sull'orientamento della partita in arrivo.
// Responsabilità: Esprimere gol e statistiche come "for/against" rispetto alla squadra di casa in arrivo.
// Utilizzo: Chiamato dai predicati e dalle utility di sintesi prima di ogni calcolo.

import type { H2HGoal, H2HMeeting, H2HMeetingStats, H2HOrientation } from '../types/domain';

export type OrientedGoal = {
  minute: number;
  /** true se segnato dalla squadra di riferimento. */
  isFor: boolean;
  penalty: boolean;
};

/**
 * Statistiche di una partita espresse come for/against rispetto a una squadra di riferimento.
 * Condivisa fra sfide dirette e partite di baseline: entrambe la costruiscono con buildStatline.
 */
export type OrientedStatline = {
  goalsFor: number;
  goalsAgainst: number;
  goalsTotal: number;
  htFor: number | null;
  htAgainst: number | null;
  htGoalsTotal: number | null;
  possessionFor: number | null;
  possessionAgainst: number | null;
  cornersFor: number | null;
  cornersAgainst: number | null;
  cornersTotal: number | null;
  shotsFor: number | null;
  shotsAgainst: number | null;
  shotsOnTargetFor: number | null;
  shotsOnTargetAgainst: number | null;
  foulsFor: number | null;
  foulsAgainst: number | null;
  foulsTotal: number | null;
  offsidesFor: number | null;
  offsidesAgainst: number | null;
  savesFor: number | null;
  savesAgainst: number | null;
  tacklesFor: number | null;
  tacklesAgainst: number | null;
  yellowCardsFor: number | null;
  yellowCardsAgainst: number | null;
  cardsTotal: number | null;
  redCardsTotal: number | null;
  bigChancesFor: number | null;
  bigChancesAgainst: number | null;
  dangerousAttacksFor: number | null;
  dangerousAttacksAgainst: number | null;
  goals: OrientedGoal[] | null;
};

export type OrientedMeeting = OrientedStatline & {
  fixtureId: number;
  date: string;
  leagueName: string | null;
  seasonName: string | null;
  /** true se la sfida era giocata nello stesso stadio della partita in arrivo. */
  playedAtUpcomingVenue: boolean;
  continuity: number | null;
};

/** Input minimo per costruire una statline. forTeamId null attribuisce ogni gol alla squadra di riferimento. */
export type StatlineSource = {
  /** true se la squadra di riferimento giocava in casa in quella partita. */
  wasHome: boolean;
  scoreHome: number;
  scoreAway: number;
  htHome: number | null;
  htAway: number | null;
  stats: H2HMeetingStats | null;
  goals: H2HGoal[] | null;
  forTeamId: number | null;
};

const sum = (a: number | null, b: number | null): number | null =>
  a === null || b === null ? null : a + b;

/**
 * Unico punto in cui i campi statistici vengono orientati.
 * Aggiungere una statistica significa toccare solo questa funzione.
 */
export function buildStatline(source: StatlineSource): OrientedStatline {
  const { wasHome, stats } = source;
  const pick = (home: number | null, away: number | null): number | null => (wasHome ? home : away);
  const pickOther = (home: number | null, away: number | null): number | null =>
    wasHome ? away : home;

  return {
    goalsFor: wasHome ? source.scoreHome : source.scoreAway,
    goalsAgainst: wasHome ? source.scoreAway : source.scoreHome,
    goalsTotal: source.scoreHome + source.scoreAway,
    htFor: wasHome ? source.htHome : source.htAway,
    htAgainst: wasHome ? source.htAway : source.htHome,
    htGoalsTotal: sum(source.htHome, source.htAway),
    possessionFor: pick(stats?.possessionHome ?? null, stats?.possessionAway ?? null),
    possessionAgainst: pickOther(stats?.possessionHome ?? null, stats?.possessionAway ?? null),
    cornersFor: pick(stats?.cornersHome ?? null, stats?.cornersAway ?? null),
    cornersAgainst: pickOther(stats?.cornersHome ?? null, stats?.cornersAway ?? null),
    cornersTotal: sum(stats?.cornersHome ?? null, stats?.cornersAway ?? null),
    shotsFor: pick(stats?.shotsHome ?? null, stats?.shotsAway ?? null),
    shotsAgainst: pickOther(stats?.shotsHome ?? null, stats?.shotsAway ?? null),
    shotsOnTargetFor: pick(stats?.shotsOnTargetHome ?? null, stats?.shotsOnTargetAway ?? null),
    shotsOnTargetAgainst: pickOther(
      stats?.shotsOnTargetHome ?? null,
      stats?.shotsOnTargetAway ?? null,
    ),
    foulsFor: pick(stats?.foulsHome ?? null, stats?.foulsAway ?? null),
    foulsAgainst: pickOther(stats?.foulsHome ?? null, stats?.foulsAway ?? null),
    foulsTotal: sum(stats?.foulsHome ?? null, stats?.foulsAway ?? null),
    offsidesFor: pick(stats?.offsidesHome ?? null, stats?.offsidesAway ?? null),
    offsidesAgainst: pickOther(stats?.offsidesHome ?? null, stats?.offsidesAway ?? null),
    savesFor: pick(stats?.savesHome ?? null, stats?.savesAway ?? null),
    savesAgainst: pickOther(stats?.savesHome ?? null, stats?.savesAway ?? null),
    tacklesFor: pick(stats?.tacklesHome ?? null, stats?.tacklesAway ?? null),
    tacklesAgainst: pickOther(stats?.tacklesHome ?? null, stats?.tacklesAway ?? null),
    yellowCardsFor: pick(stats?.yellowCardsHome ?? null, stats?.yellowCardsAway ?? null),
    yellowCardsAgainst: pickOther(stats?.yellowCardsHome ?? null, stats?.yellowCardsAway ?? null),
    cardsTotal: sum(stats?.yellowCardsHome ?? null, stats?.yellowCardsAway ?? null),
    redCardsTotal: sum(stats?.redCardsHome ?? null, stats?.redCardsAway ?? null),
    bigChancesFor: pick(stats?.bigChancesHome ?? null, stats?.bigChancesAway ?? null),
    bigChancesAgainst: pickOther(stats?.bigChancesHome ?? null, stats?.bigChancesAway ?? null),
    dangerousAttacksFor: pick(
      stats?.dangerousAttacksHome ?? null,
      stats?.dangerousAttacksAway ?? null,
    ),
    dangerousAttacksAgainst: pickOther(
      stats?.dangerousAttacksHome ?? null,
      stats?.dangerousAttacksAway ?? null,
    ),
    goals:
      source.goals === null
        ? null
        : source.goals.map((goal) => ({
            minute: goal.minute,
            isFor: source.forTeamId === null ? true : goal.teamId === source.forTeamId,
            penalty: goal.penalty,
          })),
  };
}

export function orientMeeting(meeting: H2HMeeting, orientation: H2HOrientation): OrientedMeeting {
  const wasHome = meeting.homeTeamId === orientation.homeTeamId;

  return {
    ...buildStatline({
      wasHome,
      scoreHome: meeting.scoreHome,
      scoreAway: meeting.scoreAway,
      htHome: meeting.htHome,
      htAway: meeting.htAway,
      stats: meeting.stats,
      goals: meeting.goals,
      forTeamId: orientation.homeTeamId,
    }),
    fixtureId: meeting.fixtureId,
    date: meeting.date,
    leagueName: meeting.leagueName,
    seasonName: meeting.seasonName,
    playedAtUpcomingVenue: wasHome,
    continuity: meeting.continuity,
  };
}
