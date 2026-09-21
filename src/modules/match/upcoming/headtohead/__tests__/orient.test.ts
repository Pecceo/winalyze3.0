// File: src/modules/match/upcoming/headtohead/__tests__/orient.test.ts
// Descrizione: Test della normalizzazione di una sfida sull'orientamento della partita in arrivo.
// Responsabilità: Garantire che ogni campo di OrientedStatline si inverta senza omissioni.
// Utilizzo: Regressione sulla utility orient.

import type { H2HMeeting, H2HMeetingStats, H2HOrientation } from '../types/domain';
import type { OrientedStatline, StatlineSource } from '../utils/orient';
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
        shotsHome: 8,
        shotsAway: 17,
        shotsOnTargetHome: 1,
        shotsOnTargetAway: 7,
        foulsHome: 14,
        foulsAway: 8,
        offsidesHome: 6,
        offsidesAway: 3,
        savesHome: 5,
        savesAway: 2,
        tacklesHome: 14,
        tacklesAway: 21,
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

  describe('copertura di tutti i campi statistici', () => {
    // Ogni valore è distinto — non solo entro la propria coppia casa/trasferta, ma fra TUTTI i
    // venti input — e nessuno è zero. Questo garantisce due cose insieme:
    // 1) se pick/pickOther venissero scambiati su un campo, o sum() venisse tolto da un totale,
    //    il confronto con questi numeri lo renderebbe visibile invece di passare per coincidenza;
    // 2) essendo il file una sequenza di righe quasi identiche (pick/pickOther per ogni statistica),
    //    un copia-incolla che leggesse la statistica sbagliata produrrebbe comunque un valore diverso
    //    da quello atteso, invece di combaciare per caso con un altro campo che condivide il valore.
    const HT_HOME = 2;
    const HT_AWAY = 1; // primo tempo 2-1, totale 3: non degenere, un operatore sbagliato si vedrebbe.
    const SCORE_HOME = 6;
    const SCORE_AWAY = 4;
    const POSSESSION_HOME = 38;
    const POSSESSION_AWAY = 62;
    const CORNERS_HOME = 5;
    const CORNERS_AWAY = 13;
    const SHOTS_HOME = 31;
    const SHOTS_AWAY = 43;
    const SHOTS_ON_TARGET_HOME = 7;
    const SHOTS_ON_TARGET_AWAY = 17;
    const FOULS_HOME = 9;
    const FOULS_AWAY = 19;
    const OFFSIDES_HOME = 27;
    const OFFSIDES_AWAY = 29;
    const SAVES_HOME = 25;
    const SAVES_AWAY = 15;
    const TACKLES_HOME = 35;
    const TACKLES_AWAY = 37;
    const YELLOW_CARDS_HOME = 12;
    const YELLOW_CARDS_AWAY = 8;
    const RED_CARDS_HOME = 21;
    const RED_CARDS_AWAY = 23;
    const BIG_CHANCES_HOME = 11;
    const BIG_CHANCES_AWAY = 14;
    const DANGEROUS_ATTACKS_HOME = 41;
    const DANGEROUS_ATTACKS_AWAY = 59;

    const stats: H2HMeetingStats = {
      possessionHome: POSSESSION_HOME,
      possessionAway: POSSESSION_AWAY,
      cornersHome: CORNERS_HOME,
      cornersAway: CORNERS_AWAY,
      shotsHome: SHOTS_HOME,
      shotsAway: SHOTS_AWAY,
      shotsOnTargetHome: SHOTS_ON_TARGET_HOME,
      shotsOnTargetAway: SHOTS_ON_TARGET_AWAY,
      foulsHome: FOULS_HOME,
      foulsAway: FOULS_AWAY,
      offsidesHome: OFFSIDES_HOME,
      offsidesAway: OFFSIDES_AWAY,
      savesHome: SAVES_HOME,
      savesAway: SAVES_AWAY,
      tacklesHome: TACKLES_HOME,
      tacklesAway: TACKLES_AWAY,
      yellowCardsHome: YELLOW_CARDS_HOME,
      yellowCardsAway: YELLOW_CARDS_AWAY,
      redCardsHome: RED_CARDS_HOME,
      redCardsAway: RED_CARDS_AWAY,
      bigChancesHome: BIG_CHANCES_HOME,
      bigChancesAway: BIG_CHANCES_AWAY,
      dangerousAttacksHome: DANGEROUS_ATTACKS_HOME,
      dangerousAttacksAway: DANGEROUS_ATTACKS_AWAY,
    };

    const baseSource: Omit<StatlineSource, 'wasHome'> = {
      scoreHome: SCORE_HOME,
      scoreAway: SCORE_AWAY,
      htHome: HT_HOME,
      htAway: HT_AWAY,
      stats,
      goals: null,
      forTeamId: null,
    };

    const resultWhenHome = buildStatline({ ...baseSource, wasHome: true });
    const resultWhenAway = buildStatline({ ...baseSource, wasHome: false });

    /**
     * Un caso per ciascun campo numerico di OrientedStatline (esclude `goals`, un array coperto
     * dai test sopra). whenHome/whenAway sono i valori attesi quando la squadra di riferimento
     * gioca rispettivamente in casa o in trasferta in quella sfida: se un campo mancasse dalla
     * tabella, il test "non dimentica nessun campo" qui sotto fallirebbe.
     */
    const FIELD_CASES: Array<{
      field: keyof Omit<OrientedStatline, 'goals'>;
      whenHome: number | null;
      whenAway: number | null;
    }> = [
      { field: 'goalsFor', whenHome: SCORE_HOME, whenAway: SCORE_AWAY },
      { field: 'goalsAgainst', whenHome: SCORE_AWAY, whenAway: SCORE_HOME },
      { field: 'goalsTotal', whenHome: SCORE_HOME + SCORE_AWAY, whenAway: SCORE_HOME + SCORE_AWAY },
      { field: 'htFor', whenHome: HT_HOME, whenAway: HT_AWAY },
      { field: 'htAgainst', whenHome: HT_AWAY, whenAway: HT_HOME },
      { field: 'htGoalsTotal', whenHome: HT_HOME + HT_AWAY, whenAway: HT_HOME + HT_AWAY },
      { field: 'possessionFor', whenHome: POSSESSION_HOME, whenAway: POSSESSION_AWAY },
      { field: 'possessionAgainst', whenHome: POSSESSION_AWAY, whenAway: POSSESSION_HOME },
      { field: 'cornersFor', whenHome: CORNERS_HOME, whenAway: CORNERS_AWAY },
      { field: 'cornersAgainst', whenHome: CORNERS_AWAY, whenAway: CORNERS_HOME },
      {
        field: 'cornersTotal',
        whenHome: CORNERS_HOME + CORNERS_AWAY,
        whenAway: CORNERS_HOME + CORNERS_AWAY,
      },
      { field: 'shotsFor', whenHome: SHOTS_HOME, whenAway: SHOTS_AWAY },
      { field: 'shotsAgainst', whenHome: SHOTS_AWAY, whenAway: SHOTS_HOME },
      {
        field: 'shotsOnTargetFor',
        whenHome: SHOTS_ON_TARGET_HOME,
        whenAway: SHOTS_ON_TARGET_AWAY,
      },
      {
        field: 'shotsOnTargetAgainst',
        whenHome: SHOTS_ON_TARGET_AWAY,
        whenAway: SHOTS_ON_TARGET_HOME,
      },
      { field: 'foulsFor', whenHome: FOULS_HOME, whenAway: FOULS_AWAY },
      { field: 'foulsAgainst', whenHome: FOULS_AWAY, whenAway: FOULS_HOME },
      { field: 'foulsTotal', whenHome: FOULS_HOME + FOULS_AWAY, whenAway: FOULS_HOME + FOULS_AWAY },
      { field: 'offsidesFor', whenHome: OFFSIDES_HOME, whenAway: OFFSIDES_AWAY },
      { field: 'offsidesAgainst', whenHome: OFFSIDES_AWAY, whenAway: OFFSIDES_HOME },
      { field: 'savesFor', whenHome: SAVES_HOME, whenAway: SAVES_AWAY },
      { field: 'savesAgainst', whenHome: SAVES_AWAY, whenAway: SAVES_HOME },
      { field: 'tacklesFor', whenHome: TACKLES_HOME, whenAway: TACKLES_AWAY },
      { field: 'tacklesAgainst', whenHome: TACKLES_AWAY, whenAway: TACKLES_HOME },
      { field: 'yellowCardsFor', whenHome: YELLOW_CARDS_HOME, whenAway: YELLOW_CARDS_AWAY },
      { field: 'yellowCardsAgainst', whenHome: YELLOW_CARDS_AWAY, whenAway: YELLOW_CARDS_HOME },
      {
        field: 'cardsTotal',
        whenHome: YELLOW_CARDS_HOME + YELLOW_CARDS_AWAY,
        whenAway: YELLOW_CARDS_HOME + YELLOW_CARDS_AWAY,
      },
      {
        field: 'redCardsTotal',
        whenHome: RED_CARDS_HOME + RED_CARDS_AWAY,
        whenAway: RED_CARDS_HOME + RED_CARDS_AWAY,
      },
      { field: 'bigChancesFor', whenHome: BIG_CHANCES_HOME, whenAway: BIG_CHANCES_AWAY },
      { field: 'bigChancesAgainst', whenHome: BIG_CHANCES_AWAY, whenAway: BIG_CHANCES_HOME },
      {
        field: 'dangerousAttacksFor',
        whenHome: DANGEROUS_ATTACKS_HOME,
        whenAway: DANGEROUS_ATTACKS_AWAY,
      },
      {
        field: 'dangerousAttacksAgainst',
        whenHome: DANGEROUS_ATTACKS_AWAY,
        whenAway: DANGEROUS_ATTACKS_HOME,
      },
    ];

    it('non dimentica nessun campo di OrientedStatline nella tabella dei casi', () => {
      const actualFields = Object.keys(resultWhenHome)
        .filter((key) => key !== 'goals')
        .sort();
      const coveredFields = FIELD_CASES.map((testCase) => testCase.field).sort();
      expect(coveredFields).toEqual(actualFields);
    });

    it.each(FIELD_CASES)(
      '$field vale whenHome quando la squadra di riferimento gioca in casa',
      ({ field, whenHome }) => {
        expect(resultWhenHome[field]).toBe(whenHome);
      },
    );

    it.each(FIELD_CASES)(
      '$field si inverte in whenAway quando la squadra di riferimento gioca in trasferta',
      ({ field, whenAway }) => {
        expect(resultWhenAway[field]).toBe(whenAway);
      },
    );
  });
});
