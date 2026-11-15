import { act, renderHook, waitFor } from '@testing-library/react-native';

import { getLeagueHeaderReadModel } from '@/modules/route-headers/services';

import { useLeagueDetailModel } from '../useLeagueDetailModel';

jest.mock('@/core/supabase', () => ({ supabase: {} }));
jest.mock('@/modules/route-headers/services', () => ({ getLeagueHeaderReadModel: jest.fn() }));
jest.mock('@/src/modules/leagues/detail/i18n/register', () => ({
  ld: (_: string, fallback: string) => fallback,
}));

const load = jest.mocked(getLeagueHeaderReadModel);
const model = (id = '384', season = 2) => ({
  leagueData: { id, name: 'League', country: 'Country', logo: null, countryFlag: null, season },
  seasonOptions: [1, 2, 3].map((n) => ({ id: n, name: `Season ${n}`, current: n === 2 })),
});
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe('APP-08 league/season transactions', () => {
  beforeEach(() => load.mockReset());

  it('commits a season only after success and retains the previous scope while pending', async () => {
    load.mockResolvedValueOnce(model());
    const next = deferred<ReturnType<typeof model>>();
    load.mockReturnValueOnce(next.promise);
    const { result } = renderHook(() => useLeagueDetailModel('384', false));
    await waitFor(() => expect(result.current.model?.leagueData.season).toBe(2));
    act(() => result.current.selectSeason(1));
    expect(result.current.pendingSeason).toBe(1);
    expect(result.current.model?.leagueData.season).toBe(2);
    await act(async () => next.resolve(model('384', 1)));
    expect(result.current.pendingSeason).toBeNull();
    expect(result.current.model?.leagueData.season).toBe(1);
  });

  it('preserves the previous season on failure and retries the requested season', async () => {
    load
      .mockResolvedValueOnce(model())
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(model('384', 1));
    const { result } = renderHook(() => useLeagueDetailModel('384', false));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.selectSeason(1));
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.model?.leagueData.season).toBe(2);
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.model?.leagueData.season).toBe(1));
    expect(load.mock.calls[2]?.[3]).toBe(1);
  });

  it('ignores out-of-order responses and aborts superseded requests', async () => {
    const older = deferred<ReturnType<typeof model>>();
    const newer = deferred<ReturnType<typeof model>>();
    load
      .mockResolvedValueOnce(model())
      .mockReturnValueOnce(older.promise)
      .mockReturnValueOnce(newer.promise);
    const { result } = renderHook(() => useLeagueDetailModel('384', false));
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.selectSeason(1));
    const oldSignal = load.mock.calls[1]?.[1];
    act(() => result.current.selectSeason(3));
    expect(oldSignal?.aborted).toBe(true);
    await act(async () => newer.resolve(model('384', 3)));
    await act(async () => older.resolve(model('384', 1)));
    expect(result.current.model?.leagueData.season).toBe(3);
  });

  it('hides the previous league immediately when the route changes and the next load fails', async () => {
    load.mockResolvedValueOnce(model()).mockRejectedValueOnce(new Error('offline'));
    const { result, rerender } = renderHook(
      ({ id }: { id: string }) => useLeagueDetailModel(id, false),
      { initialProps: { id: '384' } },
    );
    await waitFor(() => expect(result.current.model).not.toBeNull());
    rerender({ id: '8' });
    expect(result.current.model).toBeNull();
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.model).toBeNull();
  });

  it('retries initial failure and starts a fresh canonical selection after reopening', async () => {
    load
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(model())
      .mockResolvedValueOnce(model());
    const first = renderHook(() => useLeagueDetailModel('384', false));
    await waitFor(() => expect(first.result.current.error).toBeTruthy());
    act(() => first.result.current.retry());
    await waitFor(() => expect(first.result.current.model).not.toBeNull());
    first.unmount();
    const reopened = renderHook(() => useLeagueDetailModel('384', false));
    await waitFor(() => expect(reopened.result.current.loading).toBe(false));
    expect(load.mock.calls.map((call) => call[3])).toEqual([null, null, null]);
  });

  it('reports an explicit unavailable season when the read model has no usable season', async () => {
    load.mockResolvedValueOnce(null);
    const { result } = renderHook(() => useLeagueDetailModel('384', false));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.model).toBeNull();
    expect(result.current.error).toBe('Nessuna stagione disponibile.');
  });

  it('times out a stalled network request and offers retry without committing a season', async () => {
    jest.useFakeTimers();
    load.mockReturnValueOnce(new Promise(() => {}));
    const { result } = renderHook(() => useLeagueDetailModel('384', false));
    await act(async () => jest.advanceTimersByTime(20000));
    expect(result.current.loading).toBe(false);
    expect(result.current.model).toBeNull();
    expect(result.current.error).toBeTruthy();
    jest.useRealTimers();
  });

  it('does not fetch hidden leagues or invalid IDs', async () => {
    renderHook(() => useLeagueDetailModel('1371', true));
    const invalid = renderHook(() => useLeagueDetailModel('invalid', false));
    await waitFor(() => expect(invalid.result.current.error).toBeTruthy());
    expect(load).not.toHaveBeenCalled();
  });
});
