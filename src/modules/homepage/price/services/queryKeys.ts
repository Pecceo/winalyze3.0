// File: src/modules/homepage/price/services/queryKeys.ts
// Descrizione: Chiavi di cache per TanStack Query.
// Responsabilità: Evitare collisioni e centralizzare le chiavi del modulo.

export const priceKeys = {
  all: ['price'] as const,
  plans: () => [...priceKeys.all, 'plans'] as const,
};
