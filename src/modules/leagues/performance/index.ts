// File: src/modules/leagues/performance/index.ts
// Descrizione: Barrel del modulo Performance (leagues) per aggregare API pubblica.
// Responsabilità: Esporre componenti, hook e tipi necessari all'utilizzo del modulo dall'esterno.
// Utilizzo: import { PerformanceScreen, useTeamPerformance } from '@/modules/leagues/performance';
// Note: Evitare default export; mantenere esplicite le named per tree-shaking.

export { PerformanceScreen } from './screens/PerformanceScreen';
export { useTeamPerformance } from './hooks/useTeamPerformance';
export { ViewModeToggle } from './components/ViewModeToggle';
export { CategoryChips } from './components/CategoryChips';
export { ComparePanel } from './components/ComparePanel';
export { PerformanceGrid } from './components/PerformanceGrid';
export { PerformanceProvider, usePerformance } from './context/PerformanceProvider';
export { getTeamStatsByLeague } from './services/queries';
export { getCategories, getCategoryByKey, type PerfCategoryKey } from './utils/grid';
export * from './services/schemas';

// Esportazioni: componenti UI + hook + tipi dominio (schemas).
