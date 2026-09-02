// File: src/modules/match/upcoming/headtohead/__tests__/baseline.test.ts
// Descrizione: Test del calcolo delle frequenze di baseline.
// Responsabilità: Verificare scope home/away/match, media delle due parti e gestione dei dati assenti.
// Utilizzo: Regressione sulla utility baseline.

import type { Predicate } from '../types/constants';
import type { BaselineMatch, H2HMeetingStats } from '../types/domain';
import { baselineRate, orientBaselineMatch } from '../utils/baseline';

const match = (scoreHome: number, scoreAway: number, teamWasHome: boolean): BaselineMatch => ({
  fixtureId: 1,
  date: '2026-05-01T00:00:00Z',
  teamWasHome,
  scoreHome,
  scoreAway,
  htHome: null,
  htAway: null,
  stats: null,
  goals: null,
});

const homeWin: Predicate = {
  id: 'home_win',
  family: 'classic',
  labelKey: 'predicates.homeWin',
  baselineScope: 'match',
  onMeeting: (l) => l.goalsFor > l.goalsAgainst,
  onHomeBaseline: (l) => l.goalsFor > l.goalsAgainst,
  onAwayBaseline: (l) => l.goalsFor < l.goalsAgainst,
};

const homeScores: Predicate = {
  id: 'home_scores_2plus',
  family: 'classic',
  labelKey: 'predicates.homeScores2Plus',
  baselineScope: 'home',
  onMeeting: (l) => l.goalsFor >= 2,
  onHomeBaseline: (l) => l.goalsFor >= 2,
};

describe('orientBaselineMatch()', () => {
  it('esprime i gol dal punto di vista della squadra di riferimento', () => {
    expect(orientBaselineMatch(match(3, 1, true)).goalsFor).toBe(3);
    expect(orientBaselineMatch(match(3, 1, false)).goalsFor).toBe(1);
    expect(orientBaselineMatch(match(3, 1, false)).goalsAgainst).toBe(3);
  });

  it('inverte anche una statistica reale, non solo il punteggio, quando teamWasHome è false', () => {
    // I due lati di ogni statistica sono valori distinti e nessuno è zero: se pick/pickOther
    // fossero invertiti dentro buildStatline, o se teamWasHome venisse ignorato, il confronto con
    // questi numeri lo renderebbe visibile invece di passare per coincidenza.
    const stats: H2HMeetingStats = {
      possessionHome: 35,
      possessionAway: 65,
      cornersHome: 3,
      cornersAway: 11,
      shotsHome: 7,
      shotsAway: 18,
      shotsOnTargetHome: 2,
      shotsOnTargetAway: 9,
      foulsHome: 6,
      foulsAway: 14,
      offsidesHome: 4,
      offsidesAway: 8,
      savesHome: 6,
      savesAway: 2,
      tacklesHome: 13,
      tacklesAway: 22,
      yellowCardsHome: 1,
      yellowCardsAway: 5,
      redCardsHome: 0,
      redCardsAway: 1,
      bigChancesHome: 2,
      bigChancesAway: 7,
      dangerousAttacksHome: 30,
      dangerousAttacksAway: 55,
    };
    const awayPerspective: BaselineMatch = {
      fixtureId: 9,
      date: '2026-05-02T00:00:00Z',
      teamWasHome: false,
      scoreHome: 1,
      scoreAway: 4,
      htHome: 0,
      htAway: 2,
      stats,
      goals: null,
    };
    const result = orientBaselineMatch(awayPerspective);
    expect(result.cornersFor).toBe(11);
    expect(result.cornersAgainst).toBe(3);
    expect(result.possessionFor).toBe(65);
    expect(result.htFor).toBe(2);
    expect(result.htAgainst).toBe(0);
  });

  it('attribuisce ogni gol alla squadra di riferimento indipendentemente dal teamId', () => {
    // forTeamId è sempre null in una baseline: ogni gol è "for", perché una partita di baseline
    // si legge solo dal punto di vista della propria squadra (vedi utils/baseline.ts).
    const withGoals: BaselineMatch = {
      ...match(2, 1, true),
      goals: [
        { minute: 12, teamId: 555, penalty: false },
        { minute: 40, teamId: 999, penalty: true },
      ],
    };
    const result = orientBaselineMatch(withGoals);
    expect(result.goals?.every((goal) => goal.isFor)).toBe(true);
  });
});

describe('baselineRate()', () => {
  const homeLines = [
    match(2, 0, true),
    match(1, 1, true),
    match(0, 1, true),
    match(3, 2, true),
  ].map(orientBaselineMatch);
  const awayLines = [match(0, 2, false), match(1, 1, false), match(2, 0, false)].map(
    orientBaselineMatch,
  );

  it('scope match: media delle due frequenze', () => {
    // casa: 2 vittorie su 4 = 0.5. trasferta: la squadra ospite perde in 1 caso su 3 = 0.333.
    // La media (0.4167) è distinguibile da entrambe le frequenze prese singolarmente.
    expect(baselineRate(homeWin, homeLines, awayLines)).toBeCloseTo(0.4167, 3);
  });

  it('scope home: usa solo la baseline di casa', () => {
    expect(baselineRate(homeScores, homeLines, awayLines)).toBeCloseTo(0.5, 6);
  });

  it('restituisce null senza partite utilizzabili', () => {
    expect(baselineRate(homeScores, [], awayLines)).toBeNull();
  });

  it('ignora le partite in cui il predicato non è valutabile', () => {
    const htPredicate: Predicate = {
      id: 'ht_goalless',
      family: 'classic',
      labelKey: 'predicates.htGoalless',
      baselineScope: 'home',
      onMeeting: (l) => (l.htGoalsTotal === null ? null : l.htGoalsTotal === 0),
      onHomeBaseline: (l) => (l.htGoalsTotal === null ? null : l.htGoalsTotal === 0),
    };
    expect(baselineRate(htPredicate, homeLines, awayLines)).toBeNull();
  });

  it('scope match con una sola parte disponibile (casa) usa quella parte', () => {
    // Se il fallback dimezzasse invece di ereditare il tasso dell'unica parte disponibile,
    // otterremmo 0.25 invece di 0.5.
    expect(baselineRate(homeWin, homeLines, [])).toBeCloseTo(0.5, 6);
  });

  it('scope match con una sola parte disponibile (trasferta) usa quella parte', () => {
    // Simmetrico al test sopra ma con la sola baseline in trasferta disponibile: 1/3, non null e
    // non la sua metà (1/6).
    expect(baselineRate(homeWin, [], awayLines)).toBeCloseTo(1 / 3, 6);
  });

  it('scope match restituisce null se nessuna delle due basi ha dati utilizzabili', () => {
    expect(baselineRate(homeWin, [], [])).toBeNull();
  });
});

describe('isolamento dello scope in baselineRate()', () => {
  it('scope home ignora del tutto le linee away, anche quando produrrebbero un tasso diverso', () => {
    // homeLinesIso da sole valgono 3/4 = 0.75. awayLinesPoison, valutate con lo stesso evaluator
    // (homeScores non definisce onAwayBaseline, quindi l'unico modo di leggerle sarebbe un bug
    // che le facesse fluire nell'evaluator di casa), varrebbero 0/3 = 0. Se lo scope 'home'
    // leggesse anche solo in parte le linee away, il risultato si sposterebbe da 0.75 verso 0,
    // invece di restare 0.75.
    const homeLinesIso = [
      match(5, 0, true),
      match(4, 0, true),
      match(3, 0, true),
      match(1, 0, true),
    ].map(orientBaselineMatch);
    const awayLinesPoison = [match(9, 0, false), match(9, 1, false), match(9, 0, false)].map(
      orientBaselineMatch,
    );
    expect(baselineRate(homeScores, homeLinesIso, awayLinesPoison)).toBeCloseTo(0.75, 6);
  });

  it('scope away legge solo le linee away, ignorando quelle di casa', () => {
    const awayScoresIso: Predicate = {
      id: 'away_scores_2plus_iso',
      family: 'classic',
      labelKey: 'predicates.awayScores2Plus',
      baselineScope: 'away',
      onMeeting: (l) => l.goalsAgainst >= 2,
      onHomeBaseline: (l) => l.goalsFor >= 2,
      onAwayBaseline: (l) => l.goalsFor >= 2,
    };
    // homeLinesForAway da sole varrebbero 1/4 = 0.25 con lo stesso evaluator. Il risultato atteso
    // è invece 2/3, che arriva solo dalle linee away: se lo scope 'away' leggesse quelle di casa,
    // il valore sarebbe 0.25, non 2/3.
    const homeLinesForAway = [
      match(2, 0, true),
      match(1, 0, true),
      match(1, 0, true),
      match(1, 0, true),
    ].map(orientBaselineMatch);
    const awayLinesForAway = [match(0, 5, false), match(0, 4, false), match(0, 1, false)].map(
      orientBaselineMatch,
    );
    expect(baselineRate(awayScoresIso, homeLinesForAway, awayLinesForAway)).toBeCloseTo(2 / 3, 6);
  });
});

describe('denominatore di baselineRate()', () => {
  const matchWithHt = (
    scoreHome: number,
    scoreAway: number,
    teamWasHome: boolean,
    htHome: number | null,
    htAway: number | null,
  ): BaselineMatch => ({
    fixtureId: 2,
    date: '2026-05-04T00:00:00Z',
    teamWasHome,
    scoreHome,
    scoreAway,
    htHome,
    htAway,
    stats: null,
    goals: null,
  });

  const htGoallessLocal: Predicate = {
    id: 'ht_goalless_local',
    family: 'classic',
    labelKey: 'predicates.htGoalless',
    baselineScope: 'home',
    onMeeting: (l) => (l.htGoalsTotal === null ? null : l.htGoalsTotal === 0),
    onHomeBaseline: (l) => (l.htGoalsTotal === null ? null : l.htGoalsTotal === 0),
  };

  it('esclude dal denominatore le linee non valutabili invece di contarle come mancate', () => {
    // Una riga su quattro non ha il primo tempo disponibile. Il tasso corretto è 1/3 ≈ 0.333,
    // contando solo le tre righe valutabili. Se la riga non valutabile venisse contata come
    // "mancata" invece di essere esclusa dal campione, il denominatore salirebbe a 4 e il
    // risultato diventerebbe 0.25: un valore diverso, che questo assert esclude.
    const homeLinesMixed = [
      matchWithHt(1, 0, true, 0, 0), // 0 + 0 = 0   -> vero (primo tempo senza gol)
      matchWithHt(1, 0, true, 2, 1), // 2 + 1 = 3   -> falso
      matchWithHt(1, 0, true, null, null), // dato assente -> esclusa dal campione
      matchWithHt(1, 0, true, 0, 1), // 0 + 1 = 1   -> falso
    ].map(orientBaselineMatch);
    expect(baselineRate(htGoallessLocal, homeLinesMixed, [])).toBeCloseTo(1 / 3, 6);
  });
});
