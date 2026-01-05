// File: src/modules/match/upcoming/compare/index.ts
// Descrizione: Barrel del modulo Compare Pre-Match.
// Responsabilità: Esporre public API (screen, hook, query key) verso app/ e altri moduli.
// Utilizzo: Importare da '@/modules/match/upcoming/compare'.
export { PreMatchCompareScreen } from './screens/PreMatchCompareScreen';
export { usePreMatchCompare } from './hooks/usePreMatchCompare';
export type { PreMatchCompareScreenProps } from './screens/PreMatchCompareScreen';
export { compareStatsKey } from './services/queryKeys';
export { useCompareStatsQuery } from './services/queries';
