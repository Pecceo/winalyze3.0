// File: src/modules/leagues/teams/__tests__/useTeams.spec.tsx
// Descrizione: Test base del hook useTeams per success/error/empty (placeholder light).

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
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
  afterEach(() => jest.restoreAllMocks());
  it('does not fetch membership without a valid season', () => {
    const fetchTeams = jest.spyOn(queries, 'fetchTeamsByLeague');
    renderHook(() => useTeams('10', null), { wrapper });
    expect(fetchTeams).not.toHaveBeenCalled();
  });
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
    const { result } = renderHook(() => useTeams('10', 2026), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toHaveLength(0);
  });

  it('handles error gracefully (non-abort)', async () => {
    jest.spyOn(queries, 'fetchTeamsByLeague').mockRejectedValue(new Error('Network'));
    const { result } = renderHook(() => useTeams('10', 2026), { wrapper });
    await waitFor(() => expect(result.current.errorMessage).toBe('Network'), { timeout: 4000 });
    expect(result.current.data).toHaveLength(0);
  });

  it('can recover the full list after a membership error', async () => {
    jest
      .spyOn(queries, 'fetchTeamsByLeague')
      .mockRejectedValueOnce(new Error('Invalid teams data'))
      .mockRejectedValueOnce(new Error('Invalid teams data'))
      .mockResolvedValue([{ id: '1', name: 'Team A', logo: null }]);
    const { result } = renderHook(() => useTeams('10', 2026), { wrapper });
    await waitFor(() => expect(result.current.errorMessage).toBe('Invalid teams data'), {
      timeout: 4000,
    });
    await act(async () => {
      const refreshed = await result.current.refresh();
      expect(refreshed.isSuccess).toBe(true);
      expect(refreshed.data).toEqual([{ id: '1', name: 'Team A', logo: null }]);
    });
    await waitFor(() => {
      expect(result.current.errorMessage).toBeNull();
      expect(result.current.data).toEqual([{ id: '1', name: 'Team A', logo: null }]);
    });
  });

  it('does not show an old season if its request resolves after the new season', async () => {
    let finishOld!: (value: { id: string; name: string; logo: null }[]) => void;
    let finishNew!: (value: { id: string; name: string; logo: null }[]) => void;
    jest.spyOn(queries, 'fetchTeamsByLeague').mockImplementation(
      (_league, options) =>
        new Promise((resolve) => {
          if (options?.seasonId === 2024) finishOld = resolve;
          else finishNew = resolve;
        }),
    );
    const qc = new QueryClient();
    const stableWrapper = ({ children }: PropsWithChildren) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    );
    const hook = renderHook(({ season }: { season: number }) => useTeams('10', season), {
      wrapper: stableWrapper,
      initialProps: { season: 2024 },
    });
    hook.rerender({ season: 2025 });
    await act(async () => {
      finishNew([{ id: '2', name: 'New', logo: null }]);
    });
    await waitFor(() => expect(hook.result.current.data[0]?.name).toBe('New'));
    await act(async () => {
      finishOld([{ id: '1', name: 'Old', logo: null }]);
    });
    expect(hook.result.current.data[0]?.name).toBe('New');
    qc.clear();
  });

  it('suppresses abort errors', async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    jest.spyOn(queries, 'fetchTeamsByLeague').mockRejectedValue(abortErr);

    const { result } = renderHook(() => useTeams('10', 2026), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false), { timeout: 4000 });
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.rawError).toBeNull();
    expect(result.current.data).toHaveLength(0);
  });
});
