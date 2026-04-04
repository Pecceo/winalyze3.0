import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useLeagues } from '../hooks/useLeagues';
import { getLeagues as fetchLeagues } from '../services/getLeagues';

jest.mock('../services/getLeagues', () => ({ getLeagues: jest.fn() }));

const createWrapper = () => {
  const _queryClient = new QueryClient({
    defaultOptions: { queries: { retryDelay: 0 } },
  });
  const Wrapper: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
    <QueryClientProvider client={_queryClient}>{children}</QueryClientProvider>
  );
  return Wrapper;
};

describe('home/useLeagues hook', () => {
  afterEach(() => {
    jest.resetAllMocks();
  });

  it('returns leagues data', async () => {
    (fetchLeagues as jest.Mock).mockResolvedValue([{ id: '1', name: 'L1' }]);

    const { result } = renderHook(() => useLeagues(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.leagues).toHaveLength(1);
    expect(result.current.leagues[0].name).toBe('L1');
  });

  it('surfaces technical failures as query errors', async () => {
    (fetchLeagues as jest.Mock).mockRejectedValue(new Error('service-down'));

    const { result } = renderHook(() => useLeagues(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.error?.message).toBe('service-down'));

    expect(result.current.leagues).toEqual([]);
    expect(result.current.error?.message).toBe('service-down');
  });
});
