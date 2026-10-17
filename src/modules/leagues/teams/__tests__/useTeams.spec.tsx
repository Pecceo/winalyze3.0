// File: src/modules/leagues/teams/__tests__/useTeams.spec.tsx
// Descrizione: Test base del hook useTeams per success/error/empty (placeholder light).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React, { PropsWithChildren } from 'react';

import { useTeams } from '../hooks/useTeams';
import * as queries from '../services/queries';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/logger/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

function wrapper({ children }: PropsWithChildren) {
  const qc = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('useTeams', () => {
  it('returns data on success', async () => {
    const fetchTeams = jest.spyOn(queries, 'fetchTeamsByLeague').mockResolvedValueOnce([
      { id: '1', name: 'Team A', logo: null },
      { id: '2', name: 'Team B', logo: null },
    ]);
    const { result } = renderHook(() => useTeams('10', 2026), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fetchTeams).toHaveBeenCalledWith('10', expect.objectContaining({ seasonId: 2026 }));
    expect(result.current.data).toHaveLength(2);
  });

  it('returns empty array on empty', async () => {
    jest.spyOn(queries, 'fetchTeamsByLeague').mockResolvedValueOnce([]);
    const { result } = renderHook(() => useTeams('10'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toHaveLength(0);
  });

  it('handles error gracefully (non-abort)', async () => {
    jest.spyOn(queries, 'fetchTeamsByLeague').mockRejectedValue(new Error('Network'));
    const { result } = renderHook(() => useTeams('10'), { wrapper });
    await waitFor(() => expect(result.current.errorMessage).toBe('Network'), { timeout: 4000 });
    expect(result.current.data).toHaveLength(0);
  });

  it('suppresses abort errors', async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    jest.spyOn(queries, 'fetchTeamsByLeague').mockRejectedValue(abortErr);

    const { result } = renderHook(() => useTeams('10'), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false), { timeout: 4000 });
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.rawError).toBeNull();
    expect(result.current.data).toHaveLength(0);
  });
});
