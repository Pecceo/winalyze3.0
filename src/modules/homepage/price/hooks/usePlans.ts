// File: src/modules/homepage/price/hooks/usePlans.ts
// Descrizione: Hook per ottenere i piani con TanStack Query.
// Responsabilità: Incapsulare query, stato e mapping per i piani.

import { useQuery } from '@tanstack/react-query';

import { fetchPlans } from '../services/queries';
import { priceKeys } from '../services/queryKeys';
import type { Plan } from '../services/schemas';

// Normalizza il prezzo (es. "€79.99") estraendo il valore numerico per ordinamento.
function extractPriceValue(price: string): number {
  const m = price.match(/[\d,.]+/);
  if (!m) return Number.MAX_SAFE_INTEGER;
  const normalized = m[0].replace(',', '.');
  const val = parseFloat(normalized);
  return Number.isFinite(val) ? val : Number.MAX_SAFE_INTEGER;
}

export function usePlans(enabled = true) {
  const query = useQuery<Plan[], Error>({
    queryKey: priceKeys.plans(),
    // Passiamo il fetcher che supporta AbortSignal via React Query context
    queryFn: ({ signal }: { signal?: AbortSignal }) => fetchPlans({ signal }),
    // Retry semplice su errori transitori (EX-001)
    retry: 2,
    enabled,
    // Cache lunga per dati stabili (EX-010)
    staleTime: 1000 * 60 * 60 * 24, // 24h
    gcTime: 1000 * 60 * 60 * 24 * 7, // 7d
    // Policy UX per evitare flicker su focus (EX-011)
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
    // Normalizzazione + ordinamento crescente per prezzo (EX-012)
    select: (plans: Plan[]) => {
      const sorted = [...plans].sort(
        (a, b) => extractPriceValue(a.price) - extractPriceValue(b.price),
      );
      return sorted;
    },
  });

  return {
    data: query.data ?? [],
    loading: query.isLoading,
    error: query.error ?? null,
    refetch: query.refetch,
  };
}
