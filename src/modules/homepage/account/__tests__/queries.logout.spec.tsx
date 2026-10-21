import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useLogout } from '../services/queries';
import { accountKeys } from '../services/queryKeys';

const mockSignOut = jest.fn();

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/auth/SupabaseAuthProvider', () => ({
  useSupabaseAuth: () => ({ signOut: mockSignOut }),
}));

describe('useLogout private cache cleanup', () => {
  it('removes account data even when remote sign-out reports an error', async () => {
    mockSignOut.mockRejectedValueOnce(new Error('network'));
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    queryClient.setQueryData(accountKeys.profile('u1', 'signature'), { id: 'u1' });
    queryClient.setQueryData(['public', 'leagues'], [{ id: 1 }]);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useLogout(), { wrapper });

    result.current.mutate();
    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(queryClient.getQueriesData({ queryKey: accountKeys.root })).toEqual([]);
    expect(queryClient.getQueryData(['public', 'leagues'])).toEqual([{ id: 1 }]);
  });
});
