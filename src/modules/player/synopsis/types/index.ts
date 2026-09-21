// File: src/modules/player/synopsis/types/index.ts
// Descrizione: Re-esporta i tipi del modulo derivati dagli schemi Zod dei servizi.
// Responsabilità: Fornire API tipizzata pubblica per i consumer del modulo.
// Utilizzo: Importare tipi da '@/modules/player/synopsis'.
export type {
  OverviewStats,
  DetailedStats,
  GeneralStats,
  LineupRow,
  MatchRatingRow,
  PlayerSynopsisSummaryRpcRow,
  SuperpowerItem,
} from '../services/schemas';
export type { PlayerSynopsisSummary } from '../services/getPlayerSynopsisSummary';
