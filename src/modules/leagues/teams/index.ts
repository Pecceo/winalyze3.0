// File: src/modules/leagues/teams/index.ts
// Descrizione: Barrel del modulo leagues/teams.
// Responsabilità: Esporre API pubblica (screens, hooks, components, types, query keys).
// Utilizzo: Importato dalle route thin in app/league/[id].tsx e da altri moduli.

// Screens
export { TeamsScreen } from './screens/TeamsScreen';

// Hooks
export { useTeams } from './hooks/useTeams';
export { useTeamsDirectory } from './hooks/useTeamsDirectory';

// Components
export { TeamList } from './components/TeamList';

// Query keys & Schemas/Types
export { leaguesTeamsQueryKeys } from './services/queryKeys';
export { TeamSchema, TeamListSchema, type Team } from './services/schemas';
