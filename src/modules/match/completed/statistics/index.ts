// File: src/modules/match/completed/statistics/index.ts
// Descrizione: Barrel del modulo Match Completed Statistics.
// Responsabilità: Esporre l'API pubblica (screen, hook, tipi) della feature.
// Utilizzo: importare da qui negli screen di app/ o in altri moduli dominio.

export { MatchStatisticsTabScreen } from './screens/MatchStatisticsTabScreen';
export { useMatchStatistics } from './hooks/useMatchStatistics';
export * from './types';
