// File: src/modules/match/upcoming/headtohead/index.ts
// Descrizione: Barrel del modulo Testa a testa pre-match.
// Responsabilità: Esporre la public API verso app/ e altri moduli.
// Utilizzo: Importare da '@/modules/match/upcoming/headtohead'.
export { THRESHOLDS } from './constants/thresholds';
export type {
  BaselineMatch,
  H2HGoal,
  H2HMeeting,
  H2HMeetingStats,
  H2HOrientation,
  HeadToHeadModel,
} from './types/domain';
export { computeConstants } from './utils/constantsEngine';
export type { ConstantFamily, ConstantsResult, EvaluatedCandidate } from './types/constants';
export { computeGoalTiming } from './utils/goalTiming';
export type { GoalTimingBand, GoalTimingSummary } from './utils/goalTiming';
export { computeSummary, filterByVenue } from './utils/summary';
export type { H2HBalance, H2HSummary, RepeatedScoreline, ResultDot, Streak } from './utils/summary';
export { useHeadToHead } from './hooks/useHeadToHead';
export type { UseHeadToHeadParams, UseHeadToHeadResult } from './hooks/useHeadToHead';
