import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { isRecoverableNetworkError, useNetworkRetry } from '../hooks/useNetworkRetry';

type Props = Parameters<typeof useNetworkRetry>[0];
function Harness(props: Props) { useNetworkRetry(props); return null; }

describe('network retry', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('only recognizes recoverable network errors', () => {
    expect(isRecoverableNetworkError(new Error('fetch failed: java.net.UnknownHostException'))).toBe(true);
    expect(isRecoverableNetworkError(new Error('JWT authentication failed'))).toBe(false);
    expect(isRecoverableNetworkError(new Error('Fixture count changed during pagination'))).toBe(false);
    expect(isRecoverableNetworkError(new Error('403 forbidden: fetch failed'))).toBe(false);
  });

  test('makes at most three attempts and stops on success', async () => {
    const refresh = jest.fn().mockRejectedValue(new Error('offline'));
    const props: Props = { dayKey: 'A', error: new Error('fetch failed'), isActive: true, isFetching: false, refresh };
    let tree!: ReactTestRenderer;
    act(() => { tree = create(<Harness {...props} />); });
    for (const delay of [10_000, 30_000, 60_000]) {
      await act(async () => { jest.advanceTimersByTime(delay); });
      act(() => tree.update(<Harness {...props} error={null} isFetching />));
      act(() => tree.update(<Harness {...props} error={new Error('fetch failed')} />));
    }
    await act(async () => { jest.advanceTimersByTime(120_000); });
    expect(refresh).toHaveBeenCalledTimes(3);
    act(() => tree.update(<Harness {...props} error={null} />));
    await act(async () => { jest.advanceTimersByTime(120_000); });
    expect(refresh).toHaveBeenCalledTimes(3);
    act(() => tree.unmount());
  });

  test('cancels when inactive, fetching, changing day, or unmounting', async () => {
    const refresh = jest.fn().mockResolvedValue(undefined);
    const props: Props = { dayKey: 'A', error: new Error('Network request failed'), isActive: true, isFetching: false, refresh };
    let tree!: ReactTestRenderer;
    act(() => { tree = create(<Harness {...props} />); });
    act(() => tree.update(<Harness {...props} isActive={false} />));
    await act(async () => { jest.advanceTimersByTime(20_000); });
    expect(refresh).not.toHaveBeenCalled();
    act(() => tree.update(<Harness {...props} isFetching />));
    await act(async () => { jest.advanceTimersByTime(20_000); });
    expect(refresh).not.toHaveBeenCalled();
    act(() => tree.update(<Harness {...props} dayKey="B" />));
    await act(async () => { jest.advanceTimersByTime(9_999); });
    expect(refresh).not.toHaveBeenCalled();
    act(() => tree.unmount());
    await act(async () => { jest.advanceTimersByTime(20_000); });
    expect(refresh).not.toHaveBeenCalled();
  });
});
