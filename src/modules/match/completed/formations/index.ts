// File: src/modules/match/completed/formations/index.ts
// Descrizione: Barrel del modulo Formations (match completed). Esporta solo named exports.
// Responsabilità: Fornire API pubblica del modulo senza esportazioni di default.

export { MatchFormationsTabScreen } from './screens/MatchFormationsTabScreen';

export * from './components/FormationField';
export * from './components/TeamHeader';
export * from './components/PlayerDot';
export * from './components/PlayersGrid';
export * from './components/PlayerStatsModal';
export * from './components/SubstitutionsFilter';
export * from './components/SubstitutionsList';
export * from './components/SubstitutionRow';
export * from './components/LoadingState';

export * from './hooks/useMatchFormations';
export * from './hooks/usePlayerMatchStats';
export * from './hooks/useMatchSubstitutions';

export * from './services/getLineups';
export * from './services/getPlayerMatchStats';
export * from './services/getSubstitutionEvents';
export * from './services/getGoalEvents';
export * from './services/getCardEvents';
export * from './services/getTeamCoach';
export * from './services/queryKeys';
export * from './services/schemas';

export * from './utils/formation';
