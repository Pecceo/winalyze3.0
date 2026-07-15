// File: src/modules/leagues/performance/index.ts
// Descrizione: Barrel del modulo Performance (leagues) per aggregare API pubblica.
// Responsabilità: Esporre componenti, hook e tipi necessari all'utilizzo del modulo dall'esterno.
// Utilizzo: import { PerformanceScreen, useTeamPerformance } from '@/modules/leagues/performance';
// Note: Evitare default export; mantenere esplicite le named per tree-shaking.

export { PerformanceScreen } from './screens/PerformanceScreen';
export { useTeamPerformance } from './hooks/useTeamPerformance';
export { ViewModeToggle } from './components/ViewModeToggle';
export { MetricChips } from './components/MetricChips';
export { ComparisonStrip } from './components/ComparisonStrip';
export { PerformanceRanking } from './components/PerformanceRanking';
export { PerformanceProvider, usePerformance } from './context/PerformanceProvider';
export { getTeamStatsByLeague } from './services/queries';
export * from './services/schemas';

// Esportazioni: componenti UI + hook + tipi dominio (schemas).
