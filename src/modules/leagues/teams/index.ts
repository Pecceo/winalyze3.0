// File: src/modules/leagues/teams/index.ts
// Descrizione: Barrel del modulo leagues/teams.
// Responsabilità: Esporre API pubblica (screens, hooks, components, types, query keys, tokens).
// Utilizzo: Importato dalle route thin in app/league/[id].tsx e da altri moduli.

// Screens
export { TeamsScreen } from './screens/TeamsScreen';

// Hooks
export { useTeams } from './hooks/useTeams';

// Components
export { TeamList } from './components/TeamList';

// Query keys & Schemas/Types
export { leaguesTeamsQueryKeys } from './services/queryKeys';
export { TeamSchema, TeamListSchema, type Team } from './services/schemas';

// Tokens locali del modulo (in attesa di core tokens centralizzati)
export { tokens as teamsTokens } from './constants/tokens';
