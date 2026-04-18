import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';

import { buildWinAiDashboardFallback, fetchWinAiDashboardMetrics } from '../services/queries';
import { winAiQueryKeys } from '../services/queryKeys';
import type { WinAiBankrollBetRow, WinAiDashboardMetrics } from '../services/schemas';

export function useWinAiDashboardMetrics() {
  const query = useQuery<WinAiDashboardMetrics, Error>({
    queryKey: winAiQueryKeys.dashboard(),
    queryFn: ({ signal }) => fetchWinAiDashboardMetrics({ signal }),
    enabled: false,
    staleTime: 300_000,
    gcTime: 1_800_000,
    retry: 1,
  });

  const runSearch = useCallback(async () => {
    const result = await query.refetch();
    if (result.error) throw result.error;
    return result.data ?? null;
  }, [query]);

  const applyFallbackFromRows = useCallback(
    (rows: WinAiBankrollBetRow[]) => buildWinAiDashboardFallback(rows),
    [],
  );

  return {
    data: query.data ?? null,
    loading: query.isFetching,
    error: query.error ?? null,
    hasData: query.data !== null && query.data !== undefined,
    runSearch,
    applyFallbackFromRows,
  };
}
