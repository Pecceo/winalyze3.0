// File: src/modules/homepage/today/utils/groupBy.ts
// Descrizione: Utility generica per raggruppare un array per chiave.
// Responsabilità: Fornire funzione pura riutilizzabile senza side-effects.

export function groupBy<T, K extends string | number>(
  items: readonly T[] | null | undefined,
  keyFn: (item: T) => K,
): Record<string, T[]> {
  const arr: readonly T[] = Array.isArray(items) ? items : [];
  return arr.reduce<Record<string, T[]>>((acc, item) => {
    const key = String(keyFn(item));
    if (!acc[key]) acc[key] = [];
    acc[key].push(item);
    return acc;
  }, {});
}
