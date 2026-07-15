// File: src/modules/leagues/standings/index.ts
// Descrizione: Barrel export del modulo standings.
// Responsabilità: Esporre API pubblica del modulo.
// Utilizzo: import { StandingsScreen } from '@/src/modules/leagues/standings';

export { StandingsScreen } from './screens/StandingsScreen';
export { getStandingsByLeague } from './services/queries';
export { standingsKeys } from './services/queryKeys';
export type { Standing } from './services/schemas';
