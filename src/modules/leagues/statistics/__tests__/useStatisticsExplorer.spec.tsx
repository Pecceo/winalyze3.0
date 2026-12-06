import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';

import { useStatisticsExplorer } from '../screens/useStatisticsExplorer';
import { fetchStatisticsDataset, type StatisticsDataset } from '../services/statisticsDataset';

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
