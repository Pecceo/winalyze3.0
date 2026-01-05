import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, ReactNode } from 'react';

import { usePlayerForm } from '@/modules/player/form/hooks/usePlayerForm';

jest.mock('@/modules/player/form/services/getPlayerFormMatches', () => ({
  getPlayerFormMatches: jest.fn(async () => [{ id: 1, opponent: { id: 9 }, date: '2025-01-01' }]),
}));

describe('usePlayerForm', () => {
  test('returns success with data', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    const { result } = renderHook(() => usePlayerForm({ playerId: 1, teamId: 2 }), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.length).toBe(1);
  });
});
