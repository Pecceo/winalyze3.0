// File: src/modules/leagues/quotes/utils/index.ts
// Descrizione: Barrel delle utilità del modulo leagues/quotes.
// Responsabilità: Esportare funzioni pure di dominio.

// Deprecato: spostato in services/adapters
export { rankBookmakers, deriveCurrent } from '../services/adapters';
export { classifyPosition, matchesBucket } from './positions';
export type { PositionBucket } from '../constants/domain';
