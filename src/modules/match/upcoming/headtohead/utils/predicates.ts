// File: src/modules/match/upcoming/headtohead/utils/predicates.ts
// Descrizione: Registro dei predicati binari valutati dal motore delle costanti.
// Responsabilita: Definire cosa si puo chiedere a una partita, per famiglia di mercato.
// Utilizzo: Importato dal motore e dal calcolo della baseline.

import type {
  ConstantFamily,
  OrientedStatline,
  Predicate,
  PredicateOutcome,
} from '../types/constants';

const overTotal =
  (threshold: number, read: (line: OrientedStatline) => number | null) =>
  (line: OrientedStatline): PredicateOutcome => {
    const value = read(line);
    return value === null ? null : value > threshold;
  };

const atLeast =
  (threshold: number, read: (line: OrientedStatline) => number | null) =>
  (line: OrientedStatline): PredicateOutcome => {
    const value = read(line);
    return value === null ? null : value >= threshold;
  };

const goalsTotal = (line: OrientedStatline) => line.goalsTotal;
const cornersTotal = (line: OrientedStatline) => line.cornersTotal;
const cardsTotal = (line: OrientedStatline) => line.cardsTotal;
const foulsTotal = (line: OrientedStatline) => line.foulsTotal;
const htGoalless = (line: OrientedStatline): PredicateOutcome =>
  line.htGoalsTotal === null ? null : line.htGoalsTotal === 0;
const htOver05 = (line: OrientedStatline): PredicateOutcome =>
  line.htGoalsTotal === null ? null : line.htGoalsTotal > 0.5;
const margin2Plus = (line: OrientedStatline): PredicateOutcome =>
  Math.abs(line.goalsFor - line.goalsAgainst) >= 2;
const bothScore = (line: OrientedStatline): PredicateOutcome =>
  line.goalsFor > 0 && line.goalsAgainst > 0;
const penaltyScored = (line: OrientedStatline): PredicateOutcome =>
  line.goals === null ? null : line.goals.some((goal) => goal.penalty);

const CLASSIC: Predicate[] = [
  {
    id: 'home_win',
    family: 'classic',
    labelKey: 'predicates.homeWin',
    baselineScope: 'match',
    onMeeting: (l) => l.goalsFor > l.goalsAgainst,
    onHomeBaseline: (l) => l.goalsFor > l.goalsAgainst,
    onAwayBaseline: (l) => l.goalsFor < l.goalsAgainst,
  },
  {
    id: 'away_win',
    family: 'classic',
    labelKey: 'predicates.awayWin',
    baselineScope: 'match',
    onMeeting: (l) => l.goalsAgainst > l.goalsFor,
    onHomeBaseline: (l) => l.goalsAgainst > l.goalsFor,
    onAwayBaseline: (l) => l.goalsFor > l.goalsAgainst,
  },
  {
    id: 'home_unbeaten',
    family: 'classic',
    labelKey: 'predicates.homeUnbeaten',
    baselineScope: 'match',
    onMeeting: (l) => l.goalsFor >= l.goalsAgainst,
    onHomeBaseline: (l) => l.goalsFor >= l.goalsAgainst,
    onAwayBaseline: (l) => l.goalsFor <= l.goalsAgainst,
  },
  {
    id: 'over_1_5',
    family: 'classic',
    labelKey: 'predicates.over15',
    baselineScope: 'match',
    onMeeting: overTotal(1.5, goalsTotal),
    onHomeBaseline: overTotal(1.5, goalsTotal),
    onAwayBaseline: overTotal(1.5, goalsTotal),
  },
  {
    id: 'over_2_5',
    family: 'classic',
    labelKey: 'predicates.over25',
    baselineScope: 'match',
    onMeeting: overTotal(2.5, goalsTotal),
    onHomeBaseline: overTotal(2.5, goalsTotal),
    onAwayBaseline: overTotal(2.5, goalsTotal),
  },
  {
    id: 'over_3_5',
    family: 'classic',
    labelKey: 'predicates.over35',
    baselineScope: 'match',
    onMeeting: overTotal(3.5, goalsTotal),
    onHomeBaseline: overTotal(3.5, goalsTotal),
    onAwayBaseline: overTotal(3.5, goalsTotal),
  },
  {
    id: 'btts',
    family: 'classic',
    labelKey: 'predicates.btts',
    baselineScope: 'match',
    onMeeting: bothScore,
    onHomeBaseline: bothScore,
    onAwayBaseline: bothScore,
  },
  {
    id: 'home_scores_2plus',
    family: 'classic',
    labelKey: 'predicates.homeScores2Plus',
    baselineScope: 'home',
    onMeeting: (l) => l.goalsFor >= 2,
    onHomeBaseline: (l) => l.goalsFor >= 2,
  },
  {
    id: 'away_scores_2plus',
    family: 'classic',
    labelKey: 'predicates.awayScores2Plus',
    baselineScope: 'away',
    onMeeting: (l) => l.goalsAgainst >= 2,
    onAwayBaseline: (l) => l.goalsFor >= 2,
  },
  {
    id: 'home_clean_sheet',
    family: 'classic',
    labelKey: 'predicates.homeCleanSheet',
    baselineScope: 'home',
    onMeeting: (l) => l.goalsAgainst === 0,
    onHomeBaseline: (l) => l.goalsAgainst === 0,
  },
  {
    id: 'away_clean_sheet',
    family: 'classic',
    labelKey: 'predicates.awayCleanSheet',
    baselineScope: 'away',
    onMeeting: (l) => l.goalsFor === 0,
    onAwayBaseline: (l) => l.goalsAgainst === 0,
  },
  {
    id: 'ht_goalless',
    family: 'classic',
    labelKey: 'predicates.htGoalless',
    baselineScope: 'match',
    onMeeting: htGoalless,
    onHomeBaseline: htGoalless,
    onAwayBaseline: htGoalless,
  },
  {
    id: 'ht_over_0_5',
    family: 'classic',
    labelKey: 'predicates.htOver05',
    baselineScope: 'match',
    onMeeting: htOver05,
    onHomeBaseline: htOver05,
    onAwayBaseline: htOver05,
  },
  {
    id: 'margin_2plus',
    family: 'classic',
    labelKey: 'predicates.margin2Plus',
    baselineScope: 'match',
    onMeeting: margin2Plus,
    onHomeBaseline: margin2Plus,
    onAwayBaseline: margin2Plus,
  },
];

const STATISTICS: Predicate[] = [
  {
    id: 'corners_over_8_5',
    family: 'statistics',
    labelKey: 'predicates.cornersOver85',
    baselineScope: 'match',
    onMeeting: overTotal(8.5, cornersTotal),
    onHomeBaseline: overTotal(8.5, cornersTotal),
    onAwayBaseline: overTotal(8.5, cornersTotal),
  },
  {
    id: 'corners_over_10_5',
    family: 'statistics',
    labelKey: 'predicates.cornersOver105',
    baselineScope: 'match',
    onMeeting: overTotal(10.5, cornersTotal),
    onHomeBaseline: overTotal(10.5, cornersTotal),
    onAwayBaseline: overTotal(10.5, cornersTotal),
  },
  {
    id: 'cards_over_3_5',
    family: 'statistics',
    labelKey: 'predicates.cardsOver35',
    baselineScope: 'match',
    onMeeting: overTotal(3.5, cardsTotal),
    onHomeBaseline: overTotal(3.5, cardsTotal),
    onAwayBaseline: overTotal(3.5, cardsTotal),
  },
  {
    id: 'cards_over_4_5',
    family: 'statistics',
    labelKey: 'predicates.cardsOver45',
    baselineScope: 'match',
    onMeeting: overTotal(4.5, cardsTotal),
    onHomeBaseline: overTotal(4.5, cardsTotal),
    onAwayBaseline: overTotal(4.5, cardsTotal),
  },
  {
    id: 'fouls_over_21_5',
    family: 'statistics',
    labelKey: 'predicates.foulsOver215',
    baselineScope: 'match',
    onMeeting: overTotal(21.5, foulsTotal),
    onHomeBaseline: overTotal(21.5, foulsTotal),
    onAwayBaseline: overTotal(21.5, foulsTotal),
  },
  {
    id: 'home_sot_3plus',
    family: 'statistics',
    labelKey: 'predicates.homeSot3Plus',
    baselineScope: 'home',
    onMeeting: atLeast(3, (l) => l.shotsOnTargetFor),
    onHomeBaseline: atLeast(3, (l) => l.shotsOnTargetFor),
  },
  {
    id: 'away_sot_3plus',
    family: 'statistics',
    labelKey: 'predicates.awaySot3Plus',
    baselineScope: 'away',
    onMeeting: atLeast(3, (l) => l.shotsOnTargetAgainst),
    onAwayBaseline: atLeast(3, (l) => l.shotsOnTargetFor),
  },
  {
    id: 'home_possession_55plus',
    family: 'statistics',
    labelKey: 'predicates.homePossession55Plus',
    baselineScope: 'home',
    onMeeting: atLeast(55, (l) => l.possessionFor),
    onHomeBaseline: atLeast(55, (l) => l.possessionFor),
  },
  {
    id: 'red_card',
    family: 'statistics',
    labelKey: 'predicates.redCard',
    baselineScope: 'match',
    onMeeting: atLeast(1, (l) => l.redCardsTotal),
    onHomeBaseline: atLeast(1, (l) => l.redCardsTotal),
    onAwayBaseline: atLeast(1, (l) => l.redCardsTotal),
  },
  {
    id: 'penalty_scored',
    family: 'statistics',
    labelKey: 'predicates.penaltyScored',
    baselineScope: 'match',
    onMeeting: penaltyScored,
    onHomeBaseline: penaltyScored,
    onAwayBaseline: penaltyScored,
  },
];

export const PREDICATES: Predicate[] = [...CLASSIC, ...STATISTICS];

export function predicatesFor(family: ConstantFamily): Predicate[] {
  return PREDICATES.filter((predicate) => predicate.family === family);
}
