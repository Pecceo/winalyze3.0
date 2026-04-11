// File: src/modules/homepage/home/types/index.ts
// Descrizione: Aggregazione dei tipi del modulo Home (ex Leagues).
// Responsabilità: Riesportare i tipi definiti dagli schemi Zod del modulo.
// Utilizzo: Importare i tipi dal modulo.

export type SearchStatus = 'idle' | 'loading' | 'success' | 'empty' | 'error';

export type { League, LeagueList, SearchResult } from '../services/schemas';
