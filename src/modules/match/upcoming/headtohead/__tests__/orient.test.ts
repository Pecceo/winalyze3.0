// File: src/modules/match/upcoming/headtohead/__tests__/orient.test.ts
// Descrizione: Test della normalizzazione di una sfida sull'orientamento della partita in arrivo.
// Responsabilità: Garantire che i valori si invertano quando la sfida era giocata a campi invertiti.
// Utilizzo: Regressione sulla utility orient.

import type { H2HMeeting, H2HOrientation } from '../types/domain';
import { buildStatline, orientMeeting } from '../utils/orient';

const ORIENTATION: H2HOrientation = { homeTeamId: 10, awayTeamId: 20 };

const baseMeeting: H2HMeeting = {
  fixtureId: 1,
  date: '2025-10-04T00:00:00Z',
  leagueId: 564,
  leagueName: 'La Liga',
  seasonName: '2025/2026',
  homeTeamId: 10,
  awayTeamId: 20,
  scoreHome: 3,
  scoreAway: 1,
  htHome: 0,
  htAway: 0,
  stats: null,
  goals: null,
  continuity: null,
};

describe('orientMeeting()', () => {
  it('lascia i valori invariati quando i campi coincidono', () => {
    const result = orientMeeting(baseMeeting, ORIENTATION);
    expect(result.goalsFor).toBe(3);
    expect(result.goalsAgainst).toBe(1);
    expect(result.playedAtUpcomingVenue).toBe(true);
  });

  it('inverte i valori quando la sfida era a campi invertiti', () => {
    const away: H2HMeeting = {
      ...baseMeeting,
      fixtureId: 2,
      homeTeamId: 20,
      awayTeamId: 10,
      scoreHome: 0,
      scoreAway: 2,
      htHome: 1,
      htAway: 0,
    };
    const result = orientMeeting(away, ORIENTATION);
    expect(result.goalsFor).toBe(2);
    expect(result.goalsAgainst).toBe(0);
    expect(result.htFor).toBe(0);
    expect(result.htAgainst).toBe(1);
    expect(result.playedAtUpcomingVenue).toBe(false);
  });

  it('inverte anche le statistiche', () => {
    const away: H2HMeeting = {
      ...baseMeeting,
      homeTeamId: 20,
      awayTeamId: 10,
      stats: {
        possessionHome: 30,
        possessionAway: 70,
        cornersHome: 2,
        cornersAway: 9,
        shotsOnTargetHome: 1,
        shotsOnTargetAway: 7,
        foulsHome: 14,
        foulsAway: 8,
        yellowCardsHome: 3,
        yellowCardsAway: 1,
        redCardsHome: 0,
        redCardsAway: 0,
        bigChancesHome: 1,
        bigChancesAway: 5,
        dangerousAttacksHome: 40,
        dangerousAttacksAway: 70,
      },
    };
    const result = orientMeeting(away, ORIENTATION);
    expect(result.possessionFor).toBe(70);
    expect(result.cornersFor).toBe(9);
    expect(result.cornersAgainst).toBe(2);
    expect(result.yellowCardsFor).toBe(1);
  });

  it('propaga null quando le statistiche mancano', () => {
    const result = orientMeeting(baseMeeting, ORIENTATION);
    expect(result.possessionFor).toBeNull();
    expect(result.cornersTotal).toBeNull();
  });

  it('calcola i totali di partita indipendenti dall orientamento', () => {
    const result = orientMeeting(baseMeeting, ORIENTATION);
    expect(result.goalsTotal).toBe(4);
    expect(result.htGoalsTotal).toBe(0);
  });

  it('attribuisce i gol alla squadra indicata da forTeamId', () => {
    const withGoals: H2HMeeting = {
      ...baseMeeting,
      goals: [
        { minute: 10, teamId: 10, penalty: false },
        { minute: 20, teamId: 20, penalty: true },
      ],
    };
    const result = orientMeeting(withGoals, ORIENTATION);
    expect(result.goals?.map((goal) => goal.isFor)).toEqual([true, false]);
  });
});

describe('buildStatline()', () => {
  it('attribuisce ogni gol alla squadra di riferimento quando forTeamId e null', () => {
    const result = buildStatline({
      wasHome: false,
      scoreHome: 1,
      scoreAway: 2,
      htHome: null,
      htAway: null,
      stats: null,
      goals: [
        { minute: 10, teamId: 99, penalty: false },
        { minute: 20, teamId: 77, penalty: false },
      ],
      forTeamId: null,
    });
    expect(result.goalsFor).toBe(2);
    expect(result.goals?.every((goal) => goal.isFor)).toBe(true);
  });
});
