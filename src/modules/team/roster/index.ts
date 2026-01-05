// File: src/modules/team/roster/index.ts
// Descrizione: Barrel del modulo Team Roster. Esporta named exports di screens, hooks, servizi e componenti.
// Responsabilità: Esporre l'API pubblica del modulo senza default exports.
// Utilizzo: import { RosterTabScreen } from '@/modules/team/roster'

export { RosterTabScreen } from './screens/RosterTabScreen';
export { useRoster } from './hooks/useRoster';
export { getRoster } from './services/getRoster';
export * as rosterQueryKeys from './services/queryKeys';
export type { Player, Role } from './types';
export { RosterCard } from './components/RosterCard';
export { RosterList } from './components/RosterList';
export { FiltersChips } from './components/FiltersChips';
