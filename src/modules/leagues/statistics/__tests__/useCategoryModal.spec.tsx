import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useCategoryModal } from '../hooks/useCategoryModal';
import * as svc from '../services/queries';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

function createWrapper() {
  const qc = new QueryClient({
    defaultOptions: {
      queries: {
        gcTime: 0,
        retry: false,
        refetchOnReconnect: false,
        refetchOnWindowFocus: false,
      },
    },
  });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  return { qc, wrapper };
}

describe('useCategoryModal', () => {
  it('opens and fetches Top 20', async () => {
    jest.useFakeTimers();
    jest
      .spyOn(svc, 'fetchPlayerStatsByCategory')
      .mockResolvedValueOnce([
        {
          id: '1',
          name: 'A',
          display_name: 'A',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
          value: 10,
        },
      ])
      .mockResolvedValueOnce([
        {
          id: '1',
          name: 'A',
          display_name: 'A',
          country_id: null,
          photo: 'x',
          team_name: 'T',
          team_logo: 't',
          value: 10,
        },
      ]);

    const { qc, wrapper } = createWrapper();
    const { result, unmount } = renderHook(() => useCategoryModal('L1', 'players'), { wrapper });
    act(() => result.current.onOpen({ title: 'Gol', field: 'total_goals' }));
    await waitFor(() => expect(result.current.data.length).toBeGreaterThan(0));
    expect(result.current.title).toBe('Gol');
    act(() => result.current.onClose());
    expect(result.current.open).toBe(false);

    // Cleanup QueryClient timers/handles
    act(() => {
      jest.runOnlyPendingTimers();
    });
    unmount();
    qc.clear();
    jest.useRealTimers();
  });
});
