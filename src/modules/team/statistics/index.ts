// File: src/modules/team/statistics/index.ts
// Descrizione: Barrel del modulo Team Statistics. Esporta solo named exports.
// Responsabilità: Esporre API pubblica del modulo (screen, hooks, componenti essenziali).
// Utilizzo: import { TeamStatisticsTabScreen } from '@/modules/team/statistics';

export { TeamStatisticsTabScreen } from './screens/TeamStatisticsTabScreen';
export type { TeamStatisticsScreenProps } from './screens/TeamStatisticsTabScreen';

// Other exports (hooks/components) can be re-enabled once stabilized
// export { useTeamStatistics } from './hooks/useTeamStatistics';
// export { useShotHeatmap } from './hooks/useShotHeatmap';
// export { FiltersToggle } from './components/FiltersToggle';
// export { StatsTable } from './components/StatsTable';
// export { Heatmap } from './components/Heatmap';
// export { ShotZoneSummary } from './components/ShotZoneSummary';
// export { EmptyState } from './components/EmptyState';
// export { ErrorView } from './components/ErrorView';
// export { LoadingState } from './components/LoadingState';
