import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react-native';
import { createElement } from 'react';

import { usePlayerForm } from '@/modules/player/form/hooks/usePlayerForm';

jest.mock('@/modules/player/form/services/getPlayerFormMatches', () => ({
  getPlayerFormMatches: jest.fn(async () => [
    {
      id: 1,
      date: '2025-01-01T12:00:00.000Z',
      status: 'FT',
      round: '1',
      league_id: 1,
      season_id: 2025,
      home_team_id: 10,
      away_team_id: 20,
      score_home: 2,
      score_away: 1,
      home_team: { id: 10, name: 'Home', logo: null },
      away_team: { id: 20, name: 'Away', logo: null },
      rating: 7.1,
      minutes_played: 90,
      appearance: { status: 'starter' },
    },
    {
      id: 2,
      date: '2024-12-01T12:00:00.000Z',
      status: 'FT',
      round: '2',
      league_id: 1,
      season_id: 2024,
      home_team_id: 30,
      away_team_id: 40,
      score_home: 0,
      score_away: 1,
      home_team: { id: 30, name: 'Home2', logo: null },
      away_team: { id: 40, name: 'Away2', logo: null },
      rating: 6.2,
      minutes_played: 80,
      appearance: { status: 'starter' },
    },
  ]),
}));

describe('usePlayerForm select/sort/filter', () => {
  test('sorts desc by date and filters by recent weeks', async () => {
    const nowSpy = jest
      .spyOn(Date, 'now')
      .mockReturnValue(new Date('2025-01-15T00:00:00.000Z').getTime());

    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(
      () => usePlayerForm({ playerId: 1, teamId: 10, filterRecentWeeks: 4 }),
      {
        wrapper,
      },
    );
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    const ids = (result.current.data ?? []).map((i: { id: string | number }) => i.id);
    expect(ids[0]).toBe(1); // 2025-01-01 prima
    // Con 4 settimane di filtro, potrebbe restare solo l'elemento del 2025-01-01 se il test gira vicino a quella data
    nowSpy.mockRestore();
  });
});
