// File: src/modules/player/form/types/index.ts
// Descrizione: Tipi pubblici del modulo Player/Form, re-esportati dai relativi schemi Zod.
// Responsabilità: Esporre un'API tipizzata pulita per i consumer del modulo.
// Utilizzo: importare i tipi direttamente dal modulo (`@/modules/player/form`).

export type {
  TAppearanceStatus,
  TFixtureRow,
  TLineupRow,
  TSidelinedRow,
  TPlayerFormMatch,
  TPlayerMatchStatsRow,
} from '@/modules/player/form/services/schemas';

export type { PlayerStatsMatchRow } from '@/modules/player/form/services/getPlayerMatchStats';
