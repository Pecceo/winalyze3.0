// File: src/modules/homepage/account/services/queryKeys.ts
// Descrizione: Factory di query keys per TanStack Query.
// Responsabilità: Evitare stringhe magiche per le chiavi delle query del modulo Account.

export const accountKeys = {
  root: ['account'] as const,
  profile: (userId?: string, signature?: string) =>
    [...accountKeys.root, 'profile', userId ?? 'anon', signature ?? 'default'] as const,
  flags: () => [...accountKeys.root, 'flags'] as const,
  plan: (planId?: string | null) =>
    [...accountKeys.root, 'plan', planId ?? 'unknown'] as const,
};
