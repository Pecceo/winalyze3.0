// File: src/modules/leagues/quotes/hooks/index.ts
// Descrizione: Barrel degli hooks del modulo leagues/quotes.
// Responsabilità: Esportare hooks di orchestrazione e stato.

export { useQuotesFlow } from './useQuotesFlow';
export type { Category, BetType } from '../constants/domain';
export type { QuotesState } from './useQuotesFlow';
