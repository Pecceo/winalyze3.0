// File: src/modules/match/upcoming/headtohead/index.ts
// Descrizione: Barrel del modulo Testa a testa pre-match.
// Responsabilità: Esporre la public API verso app/ e altri moduli.
// Utilizzo: Importare da '@/modules/match/upcoming/headtohead'.
export { PreMatchHeadToHeadScreen } from './screens/PreMatchHeadToHeadScreen';
export type { PreMatchHeadToHeadScreenProps } from './screens/PreMatchHeadToHeadScreen';
export { TeamLogo } from './components/TeamLogo';
export type { TeamLogoProps } from './components/TeamLogo';
export { SurplusBar } from './components/SurplusBar';
export type { SurplusBarProps } from './components/SurplusBar';
export { DeltaBar } from './components/DeltaBar';
export type { DeltaBarProps } from './components/DeltaBar';
export { ConstantIcon, MetricIcon } from './components/ConstantIcon';
export type { ConstantIconProps, MetricIconProps } from './components/ConstantIcon';
export { ConstantHeroCard } from './components/ConstantHeroCard';
export type { ConstantHeroCardProps } from './components/ConstantHeroCard';
export { ConstantDeltaRow } from './components/ConstantDeltaRow';
export type { ConstantDeltaRowProps } from './components/ConstantDeltaRow';
export { GoalTimingCard } from './components/GoalTimingCard';
export type { GoalTimingCardProps } from './components/GoalTimingCard';
export { MinuteRing } from './components/MinuteRing';
export type { MinuteRingProps } from './components/MinuteRing';
export { RepeatedScorelinesCard } from './components/RepeatedScorelinesCard';
export type { RepeatedScorelinesCardProps } from './components/RepeatedScorelinesCard';
export { RivalryContextCard } from './components/RivalryContextCard';
export type { RivalryContextCardProps } from './components/RivalryContextCard';
export { useHeadToHead } from './hooks/useHeadToHead';
export type { UseHeadToHeadParams, UseHeadToHeadResult } from './hooks/useHeadToHead';
export { THRESHOLDS } from './constants/thresholds';
export { computeConstants } from './utils/constantsEngine';
export { computeGoalTiming } from './utils/goalTiming';
export { computeSummary, filterByVenue } from './utils/summary';
export { computeAverages } from './utils/averages';
export type { ConstantFamily, ConstantsResult, EvaluatedCandidate } from './types/constants';
export type {
  BaselineMatch,
  H2HGoal,
  H2HMeeting,
  H2HMeetingStats,
  H2HOrientation,
  H2HRivalryStatus,
  H2HTeamIdentity,
  HeadToHeadModel,
} from './types/domain';
export type { GoalTimingBand, GoalTimingSummary } from './utils/goalTiming';
export type { H2HBalance, H2HSummary, RepeatedScoreline, ResultDot, Streak } from './utils/summary';
export {
  headToHeadBaselineKey,
  headToHeadContinuityKey,
  headToHeadGoalsKey,
  headToHeadMeetingsKey,
  headToHeadRivalryKey,
} from './services/queryKeys';
