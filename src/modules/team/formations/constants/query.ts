// File: src/modules/team/formations/constants/query.ts
// Descrizione: Costanti di caching e timeout per il modulo Formazioni squadra.
// Responsabilità: Centralizzare intervalli e timeout per TanStack Query e servizi.
// Utilizzo: import { FORMATIONS_QUERY_CONFIG } from './constants/query';

export const FORMATIONS_QUERY_CONFIG = {
  // EX-008: cache strategy più lunga coerente col dominio (formazioni cambiano raramente)
  staleTimeMs: 60 * 60 * 1000, // 60 minuti
  gcTimeMs: 24 * 60 * 60 * 1000, // 24 ore
  timeoutMs: 8000,
} as const;

export type FormationsQueryConfig = typeof FORMATIONS_QUERY_CONFIG;
