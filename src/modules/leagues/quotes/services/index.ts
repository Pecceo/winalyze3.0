// File: src/modules/leagues/quotes/services/index.ts
// Descrizione: Barrel dei services del modulo leagues/quotes.
// Responsabilità: Esportare query, queryKeys e schemas/tipi.

export * as queryKeys from './queryKeys';
export {
  getUpcomingMatchesForNextRound,
  getMarketsForFixtureByCategory,
  getOddsForFixtureMarket,
} from './queries';
export * from './schemas';
export { rankBookmakers, deriveCurrent, sortOddsRows, getOutcomeLabel } from './adapters';
