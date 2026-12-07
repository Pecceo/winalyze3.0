import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useStatisticsExplorer } from '../screens/useStatisticsExplorer';
import { fetchPlayerStatisticMatches } from '../services/statisticsContributions';
import { fetchStatisticsDataset, type StatisticsDataset } from '../services/statisticsDataset';

jest.mock('../services/statisticsContributions', () => ({
  ...jest.requireActual('../services/statisticsContributions'),
  fetchPlayerStatisticMatches: jest.fn(),
}));

jest.mock('../services/statisticsDataset', () => ({
  ...jest.requireActual('../services/statisticsDataset'),
  fetchStatisticsDataset: jest.fn(),
}));
const fetchData = fetchStatisticsDataset as jest.Mock;
const data = (goals: number): StatisticsDataset => ({
  loadedAt: '2026-12-06T15:00:00Z',
  facts: [
    {
      id: '18',
      name: 'Inter',
      image: null,
      clubId: '18',
      clubName: 'Inter',
      clubImage: null,
      role: null,
      appearances: 1,
      minutes: 90,
      values: { goals },
    },
  ],
});
function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

describe('statistics scope and explicit update application', () => {
  beforeEach(() => fetchData.mockReset());
  it('keeps observed zeros in the benchmark population but out of the ranking and identifies unavailable searches', async () => {
    const playerData = {
      ...data(2),
      facts: [
        { ...data(2).facts[0]!, id: '1', name: 'Scorer', role: 27, values: { total_goals: 2 } },
        { ...data(2).facts[0]!, id: '2', name: 'Zero', role: 27, values: { total_goals: 0 } },
        { ...data(2).facts[0]!, id: '3', name: 'Missing', role: 27, values: { total_goals: null } },
      ],
    };
    fetchData.mockResolvedValue(playerData);
    const { wrapper, client } = setup();
    const { result } = renderHook(() => useStatisticsExplorer('384', '27895'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setArea('players'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.selectMetric('player_goals'));
    expect(result.current.rows.map((r) => r.id)).toEqual(['1']);
    expect(result.current.populationRows.map((r) => r.id)).toEqual(['1', '2']);
    act(() => result.current.setSearch('Zero'));
    expect(result.current.missingMatches).toEqual([{ id: '2', name: 'Zero', reason: 'zero' }]);
    act(() => result.current.setSearch('Missing'));
    expect(result.current.missingMatches).toEqual([
      { id: '3', name: 'Missing', reason: 'missing' },
    ]);
    client.clear();
  });
  it('does not replace new-generation match evidence with a late response from the old popup', async () => {
    const oldData = {
      ...data(2),
      facts: [{ ...data(2).facts[0]!, id: '1', role: 27, values: { total_goals: 2 } }],
    };
    const newData = {
      ...oldData,
      loadedAt: '2026-12-07T12:00:00Z',
      facts: [{ ...oldData.facts[0]!, values: { total_goals: 3 } }],
    };
    let updated = false;
    fetchData.mockImplementation(async () => (updated ? newData : oldData));
    let resolveOld: (v: StatisticsDataset['facts']) => void = () => undefined;
    (fetchPlayerStatisticMatches as jest.Mock)
      .mockReset()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveOld = resolve;
          }),
      )
      .mockResolvedValueOnce([{ ...oldData.facts[0]!, fixtureId: 'new' }]);
    const { wrapper, client } = setup();
    const { result } = renderHook(() => useStatisticsExplorer('384', '27895'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.setArea('players'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.selectMetric('player_goals'));
    act(() => result.current.setDetail(result.current.rows[0]!));
    await waitFor(() => expect(fetchPlayerStatisticMatches).toHaveBeenCalledTimes(1));
    updated = true;
    await act(async () => {
      await result.current.refresh();
    });
    act(() => result.current.applyUpdate());
    expect(result.current.detail).toBeNull();
    act(() => result.current.setDetail(result.current.rows[0]!));
    await waitFor(() => expect(result.current.detailFacts[0]?.fixtureId).toBe('new'));
    await act(async () => {
      resolveOld([{ ...oldData.facts[0]!, fixtureId: 'old' }]);
    });
    expect(result.current.detailFacts[0]?.fixtureId).toBe('new');
    client.clear();
  });
  it('keeps ranking and detail on the acquired dataset until the update is applied', async () => {
    fetchData.mockResolvedValueOnce(data(2)).mockResolvedValueOnce(data(7));
    const { wrapper, client } = setup();
    const { result } = renderHook(() => useStatisticsExplorer('384', '27895'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.selectMetric('team_goals_for'));
    act(() => result.current.setDetail(result.current.rows[0] ?? null));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.rows[0]?.value).toBe(2);
    expect(result.current.detail?.value).toBe(2);
    expect(result.current.updateAvailable).toBe(true);
    act(() => result.current.applyUpdate());
    expect(result.current.rows[0]?.value).toBe(7);
    expect(result.current.detail).toBeNull();
    client.clear();
  });
  it('retains the current data on refresh failure', async () => {
    fetchData.mockResolvedValueOnce(data(2)).mockRejectedValueOnce(new Error('offline'));
    const { wrapper, client } = setup();
    const { result } = renderHook(() => useStatisticsExplorer('384', '27895'), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.selectMetric('team_goals_for'));
    await act(async () => {
      await result.current.refresh();
    });
    expect(result.current.rows[0]?.value).toBe(2);
    expect(result.current.refreshError).toBe(true);
    expect(result.current.error).toBe(false);
    client.clear();
  });
  it('discards an update arriving after the league has changed', async () => {
    let resolveUpdate: (value: StatisticsDataset) => void = () => undefined;
    fetchData
      .mockResolvedValueOnce(data(2))
      .mockImplementationOnce(
        () =>
          new Promise<StatisticsDataset>((resolve) => {
            resolveUpdate = resolve;
          }),
      )
      .mockResolvedValueOnce(data(4));
    const { wrapper, client } = setup();
    const { result, rerender } = renderHook(
      ({ league }: { league: string }) => useStatisticsExplorer(league, '27895'),
      { wrapper, initialProps: { league: '384' } },
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => {
      void result.current.refresh();
    });
    rerender({ league: '8' });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      resolveUpdate(data(99));
    });
    expect(result.current.updateAvailable).toBe(false);
    act(() => result.current.selectMetric('team_goals_for'));
    expect(result.current.rows[0]?.value).toBe(4);
    client.clear();
  });
});
