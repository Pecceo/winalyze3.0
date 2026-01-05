// File: src/modules/homepage/duels/constants/urls.ts
// Descrizione: Costanti e helper per URL remoti riusati nel modulo.
// Responsabilità: Evitare duplicazioni di stringhe URL (dicebear avatar fallback).
// Utilizzo: Usare DICEBEAR_AVATAAR_URL(seed) nei componenti.

// Rinominato: AVATAAR -> AVATAR (fix typo). Manteniamo alias deprecato per compatibilità.
export const DICEBEAR_AVATAR_URL = (seed: string): string =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed)}`;

/** @deprecated Usa DICEBEAR_AVATAR_URL */
export const DICEBEAR_AVATAAR_URL = DICEBEAR_AVATAR_URL;

// NOTE: Se il servizio cambia versione/path, modificare qui unicamente.
