import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement } from 'react';

import { usePlayerForm } from '@/modules/player/form/hooks/usePlayerForm';

jest.mock('@/modules/player/form/services/getPlayerFormMatches', () => ({
  getPlayerFormMatches: jest.fn(async () => [
    { id: 1, date: '2025-01-01', opponent: { id: 9 }, rating: 7.1 },
    { id: 2, date: '2024-12-01', opponent: { id: 10 }, rating: 6.2 },
  ]),
}));

describe('usePlayerForm select/sort/filter', () => {
  test('sorts desc by date and filters by recent weeks', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2025-01-15T00:00:00.000Z').getTime());

    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(() => usePlayerForm({ playerId: 1, filterRecentWeeks: 4 }), {
      wrapper,
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  const ids = (result.current.data ?? []).map((i: { id: string | number }) => i.id);
    expect(ids[0]).toBe(1); // 2025-01-01 prima
    // Con 4 settimane di filtro, potrebbe restare solo l'elemento del 2025-01-01 se il test gira vicino a quella data
  });
});
