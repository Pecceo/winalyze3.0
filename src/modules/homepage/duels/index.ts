// File: src/modules/homepage/duels/index.ts
// Descrizione: Barrel file del modulo Duels (ex Compare Teams).
// Responsabilità: Esportare l'API pubblica del modulo (screens + hooks principali).

export { DuelsTeamsScreen } from './screens/DuelsTeamsScreen';
export { DuelsAdhocScreen } from './screens/DuelsAdhocScreen';
export { useCompareFlow as useDuelsFlow } from './hooks/useCompareFlow';
export { useLeaguesList } from './hooks/useLeaguesList';
export { useTeamsByLeague } from './hooks/useTeamsByLeague';
export { useResolveFixture } from './hooks/useResolveFixture';

// I servizi/schemas interni restano interni; route usa solo le Screen esposte.
