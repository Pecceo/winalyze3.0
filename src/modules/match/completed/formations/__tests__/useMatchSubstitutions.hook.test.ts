// File: src/modules/match/completed/formations/__tests__/useMatchSubstitutions.hook.test.ts
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { createElement } from 'react';

import { useMatchSubstitutions } from '../hooks/useMatchSubstitutions';
import * as goalsSvc from '../services/getGoalEvents';
import * as subsSvc from '../services/getSubstitutionEvents';
import type { TGoalEventRow, TSubEventRow } from '../services/schemas';

jest.spyOn(goalsSvc, 'getGoalEvents').mockResolvedValue([] as unknown as TGoalEventRow[]);
jest
  .spyOn(subsSvc, 'getSubstitutionEvents')
  .mockResolvedValue([
    {
      minute: 60,
      player: { id: 10, display_name: 'In' },
      related_player: { id: 20, display_name: 'Out', team_id: 1 },
    },
  ] as unknown as TSubEventRow[]);

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return createElement(QueryClientProvider, { client }, children as React.ReactNode);
}

describe('useMatchSubstitutions', () => {
  it('filters by home/away/all', async () => {
    const { result, rerender } = renderHook(
      () => useMatchSubstitutions({ fixtureId: 'f', homeTeamId: 1, awayTeamId: 2 }),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.all.length).toBe(1);

    // default all
    expect(result.current.filtered.length).toBe(1);
    // set home
    act(() => {
      result.current.setFilter('home');
    });
    rerender({});
    await waitFor(() => expect(result.current.filter).toBe('home'));
    expect(result.current.grouped.home.length).toBe(1);
    // set away
    act(() => {
      result.current.setFilter('away');
    });
    rerender({});
    await waitFor(() => expect(result.current.filter).toBe('away'));
    expect(result.current.grouped.away.length).toBe(0);
  });
});
