// File: src/modules/match/upcoming/combined-formations/constants/tokens.ts
// Descrizione: Re-export dei token centralizzati dal tema core.
// Responsabilità: Mantenere compatibilità nei componenti del modulo puntando ai token condivisi.
// Utilizzo: Importare `combinedTokens` come in precedenza; la definizione risiede in core/theme.

import {
  combinedFormationsTokens,
  type CombinedFormationsTokens,
} from '@/core/theme/tokens/combinedFormations';

export const combinedTokens = combinedFormationsTokens;
export type CombinedTokens = CombinedFormationsTokens;
