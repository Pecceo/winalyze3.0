// File: src/modules/player/synopsis/index.ts
// Descrizione: Barrel file del modulo player/synopsis.
// Responsabilità: Esportare pubblicamente screen, componenti, hooks, servizi e tipi.
// Utilizzo: Importare dal modulo tramite '@/modules/player/synopsis'.
export { PlayerSynopsisTabScreen } from './screens/PlayerSynopsisTabScreen';

export { StatsCards } from './components/StatsCards';
export { SuperpowersList } from './components/SuperpowersList';
export { ProsCons } from './components/ProsCons';
export { PositionRatingsField } from './components/PositionRatingsField';
export { LoadingState } from './components/LoadingState';

export { usePlayerSynopsis } from './hooks/usePlayerSynopsis';
export { usePositionRatings } from './hooks/usePositionRatings';

export { queryKeys } from './services/queryKeys';
export { getPlayerSynopsisSummary } from './services/getPlayerSynopsisSummary';
export { getOverviewStats } from './services/getOverviewStats';
export { getDetailedStats } from './services/getDetailedStats';
export { getGeneralStats } from './services/getGeneralStats';
export { getSidelinedCount } from './services/getSidelinedCount';
export { getLineups } from './services/getLineups';
export { getMatchRatings } from './services/getMatchRatings';
export { getSuperpowers } from './services/getSuperpowers';

export type {
  OverviewStats,
  DetailedStats,
  LineupRow,
  MatchRatingRow,
  SuperpowerItem,
} from './types';
