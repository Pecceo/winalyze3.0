import { act, renderHook } from '@testing-library/react-native';
import React from 'react';
import type { SharedValue } from 'react-native-reanimated';
import * as Worklets from 'react-native-worklets';

import {
  LeagueTabScrollContext,
  useLeagueTabScroll,
  type LeagueScrollBridge,
} from '../useLeagueTabScroll';

type TestContext = { interacting: boolean; bottomBounce: boolean };
type TestHandler = (event: Record<string, unknown>, context: TestContext) => void;
const mockHandlers: Array<Record<string, TestHandler | undefined>> = [];
const mockPendingRnCallbacks: Array<() => unknown> = [];

function getCapturedHandlers(index = 0) {
  const handlers = mockHandlers[index];
  if (!handlers) throw new Error(`Expected captured scroll handlers at index ${index}`);
  return handlers;
}

function getPendingRnCallback(index: number) {
  const callback = mockPendingRnCallbacks[index];
  if (!callback) throw new Error(`Expected pending RN callback at index ${index}`);
  return callback;
}

jest.mock('react-native-reanimated', () => {
  const actual = jest.requireActual('react-native-reanimated');
  return {
    ...actual,
    useAnimatedScrollHandler: (handlers: Record<string, TestHandler>) => {
      mockHandlers.push(handlers);
      return {};
    },
  };
});

const shared = <T,>(value: T) => ({ value }) as SharedValue<T>;

function makeState(focused: boolean): LeagueScrollBridge {
  return {
    progress: shared(0.8),
    reduceMotion: shared(false),
    settling: shared(true),
    settleTarget: shared<number | null>(1),
    settleGeneration: shared(4),
    focused: shared(focused),
    offset: shared(140),
    previousOffset: shared(140),
    maxOffset: shared(500),
    suppressExpansion: shared(false),
    allowTopReveal: shared<boolean | null>(true),
    interacting: shared(false),
    contentHeight: shared<number | null>(1000),
    viewportHeight: shared<number | null>(500),
  };
}

describe('useLeagueTabScroll focus guard', () => {
  let scheduleSpy: jest.SpyInstance;

  beforeEach(() => {
    mockHandlers.length = 0;
    mockPendingRnCallbacks.length = 0;
    scheduleSpy = jest.spyOn(Worklets, 'scheduleOnRN');
  });

  afterEach(() => {
    scheduleSpy.mockRestore();
    jest.useRealTimers();
  });

  it('ignores delayed drag and momentum callbacks from an inactive tab', () => {
    const state = makeState(false);
    const wrapper = ({ children }: React.PropsWithChildren) => (
      <LeagueTabScrollContext.Provider value={state}>{children}</LeagueTabScrollContext.Provider>
    );
    renderHook(() => useLeagueTabScroll(), { wrapper });
    const handlers = getCapturedHandlers();
    const context = { interacting: false, bottomBounce: false };

    act(() => {
      handlers.onBeginDrag?.({}, context);
      handlers.onMomentumBegin?.({}, context);
      handlers.onEndDrag?.({}, context);
      handlers.onMomentumEnd?.({}, context);
    });

    expect(context).toEqual({ interacting: false, bottomBounce: false });
    expect(state.interacting.value).toBe(false);
    expect(state.settling.value).toBe(true);
    expect(state.settleTarget.value).toBe(1);
    expect(state.settleGeneration.value).toBe(4);
    expect(scheduleSpy).not.toHaveBeenCalled();
  });

  it('drops an end-drag settle from an earlier focus generation', async () => {
    jest.useFakeTimers();
    const state = makeState(true);
    state.settling.value = false;
    state.settleTarget.value = null;
    const wrapper = ({ children }: React.PropsWithChildren) => (
      <LeagueTabScrollContext.Provider value={state}>{children}</LeagueTabScrollContext.Provider>
    );
    renderHook(() => useLeagueTabScroll(), { wrapper });
    const handlers = getCapturedHandlers();
    const context = { interacting: false, bottomBounce: false };
    const timersBeforeEndDrag = jest.getTimerCount();

    await act(async () => {
      handlers.onEndDrag?.({}, context);
      await Promise.resolve();
    });
    expect(jest.getTimerCount()).toBeGreaterThan(timersBeforeEndDrag);

    act(() => {
      state.focused.value = false;
      state.focused.value = true;
      state.settleGeneration.value += 1;
      jest.advanceTimersByTime(100);
    });

    expect(state.settling.value).toBe(false);
    expect(state.settleTarget.value).toBeNull();
  });

  it('ignores out-of-order RN callbacks before canceling a newer settle', async () => {
    jest.useFakeTimers();
    const state = makeState(true);
    state.settling.value = false;
    state.settleTarget.value = null;
    const wrapper = ({ children }: React.PropsWithChildren) => (
      <LeagueTabScrollContext.Provider value={state}>{children}</LeagueTabScrollContext.Provider>
    );
    renderHook(() => useLeagueTabScroll(), { wrapper });
    const handlers = getCapturedHandlers();
    const context = { interacting: false, bottomBounce: false };
    scheduleSpy.mockImplementation((callback, ...args) => {
      mockPendingRnCallbacks.push(() => callback(...args));
    });

    act(() => {
      handlers.onEndDrag?.({}, context);
      handlers.onMomentumBegin?.({}, context);
      handlers.onMomentumEnd?.({}, context);
    });
    expect(state.settleGeneration.value).toBe(7);
    expect(mockPendingRnCallbacks).toHaveLength(3);

    await act(async () => {
      // Deliver the current settle first, then the older end-drag and cancel callbacks.
      getPendingRnCallback(2)();
      getPendingRnCallback(0)();
      getPendingRnCallback(1)();
      expect(jest.getTimerCount()).toBeGreaterThan(0);
      jest.advanceTimersByTime(120);
      await Promise.resolve();
    });

    expect(state.settling.value).toBe(true);
    expect(state.settleTarget.value).toBe(1);
    expect(state.settleGeneration.value).toBe(8);
  });
});
