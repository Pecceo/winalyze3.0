import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React, { type PropsWithChildren } from 'react';

import { useTeamsDirectory } from '../hooks/useTeamsDirectory';
import * as source from '../services/directoryStandings';

const mockRefreshTeams = jest.fn();
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('../hooks/useTeams', () => ({
  useTeams: () => ({
    data: [{ id: '1', name: 'Team', logo: null }],
    loading: false,
    errorMessage: null,
    refresh: mockRefreshTeams,
  }),
}));

it('keeps the APP-10 cache separate from the directory data', async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const app10Key = ['leagues', 'standings', 'league', '384', '23746'];
  const app10Data = [{ team_id: '1', points: 999 }];
  client.setQueryData(app10Key, app10Data);
  const fetch = jest.spyOn(source, 'fetchDirectoryStandings').mockResolvedValue([
    {
      teamId: '1',
      stageId: null,
      groupId: null,
      roundId: null,
      groupName: null,
      position: null,
      points: 34,
      form: 'WWDLD',
    },
  ]);
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useTeamsDirectory('384', 23746), { wrapper });
  await waitFor(() => expect(result.current.rows[0]?.points).toBe(34));
  expect(client.getQueryData(app10Key)).toEqual(app10Data);
  client.setQueryData(app10Key, [{ team_id: '1', points: 123 }]);
  expect(result.current.rows[0]?.points).toBe(34);
  expect(fetch).toHaveBeenCalled();
  fetch.mockRestore();
  client.clear();
});

it('keeps membership available on standings error and recovers on retry', async () => {
  mockRefreshTeams.mockClear();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const fetch = jest
    .spyOn(source, 'fetchDirectoryStandings')
    .mockRejectedValueOnce(new Error('Invalid standings data'))
    .mockRejectedValueOnce(new Error('Still unavailable'))
    .mockResolvedValue([
      {
        teamId: '1',
        stageId: null,
        groupId: null,
        roundId: null,
        groupName: null,
        position: null,
        points: 34,
        form: 'WWDLD',
      },
    ]);
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(() => useTeamsDirectory('384', 23746), { wrapper });
  await waitFor(() => expect(result.current.standingsError).toBeTruthy());
  expect(result.current.rows).toMatchObject([
    { id: '1', name: 'Team', position: null, points: null },
  ]);
  act(() => {
    void result.current.refreshStandings();
  });
  await waitFor(() => expect(result.current.standingsError?.message).toBe('Still unavailable'));
  expect(result.current.rows[0]?.name).toBe('Team');
  act(() => {
    void result.current.refreshStandings();
  });
  await waitFor(() => expect(result.current.rows[0]?.points).toBe(34));
  expect(result.current.standingsError).toBeNull();
  expect(mockRefreshTeams).not.toHaveBeenCalled();
  fetch.mockRestore();
  client.clear();
});
