// File: src/modules/leagues/matchday/index.ts
// Descrizione: Barrel pubblico del modulo leagues/matchday.
// Responsabilità: Esporre API pubbliche (screens/components/hooks) del modulo.

export { MatchdayScreen } from './screens/MatchdayScreen';
export { MatchdayMatches } from './components/MatchdayMatches';
export type {
  MatchdayRecoveryEvent,
  MatchdayRecoveryKind,
  MatchdayRecoveryReadModel,
} from './components/MatchdayMatches';
export { LoadingState } from './components/LoadingState';
export * from './hooks/useMatchdayMatches';
