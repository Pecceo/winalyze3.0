// File: src/modules/player/form/services/queryKeys.ts
// Descrizione: Factory centralizzata delle chiavi TanStack Query per il modulo Player/Form.
// Responsabilità: Definire chiavi stabili e tipizzate per caching/invalidazione delle query.
// Utilizzo: import { queryKeys } from '@/modules/player/form/services/queryKeys';

export const queryKeys = {
  player: {
    form: {
      matches: (playerId: string | number) =>
        ['player', String(playerId), 'form', 'matches'] as const,
    },
  },
} as const;
