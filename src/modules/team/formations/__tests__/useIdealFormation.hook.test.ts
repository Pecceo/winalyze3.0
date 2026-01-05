import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement, ReactNode } from 'react';

import { useIdealFormation } from '../hooks/useIdealFormation';

jest.mock('../services/getIdealFormation', () => ({
  getIdealFormation: jest.fn(async () => ({ players: [], formation: '' })),
}));

describe('useIdealFormation', () => {
  test('returns empty initially and success state', async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children as ReactNode);

    const { result } = renderHook(() => useIdealFormation(1), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ players: [], formation: '' });
  });
});
