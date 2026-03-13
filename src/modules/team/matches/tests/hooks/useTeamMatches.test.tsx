import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useTeamMatches } from '@/modules/team/matches/hooks/useTeamMatches';

jest.mock('../../services/getTeamMatches', () => ({
  getTeamMatches: jest.fn(async () => ({ matches: [{ id: 1 }], seasonName: '2024/25' })),
}));

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('useTeamMatches', () => {
  it('returns matches and season name', async () => {
    const { result } = renderHook(
      () =>
        useTeamMatches('10', {
          mode: 'single',
          pairs: [{ leagueId: 99, seasonId: 3 }],
          cacheKey: 'single:99:3',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.matches).toHaveLength(1);
    expect(result.current.seasonName).toBe('2024/25');
    expect(result.current.error).toBeNull();
  });
});
