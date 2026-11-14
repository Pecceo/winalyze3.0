import React from 'react';
import TestRenderer, { act, create } from 'react-test-renderer';

const mockLocation = jest.fn();
const mockScroll = jest.fn();
jest.mock('react-native', () => {
  const ReactLocal = jest.requireActual('react');
  return {
    SectionList: ReactLocal.forwardRef((props: object, ref: React.Ref<unknown>) => {
      ReactLocal.useImperativeHandle(ref, () => ({ scrollToLocation: mockLocation, getScrollResponder: () => ({ scrollTo: mockScroll }) }));
      return ReactLocal.createElement('SectionList', props);
    }),
    View: 'View', ScrollView: 'ScrollView', RefreshControl: 'RefreshControl',
  };
});
jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/i18n', () => ({ t: (_key: string, fallback: string) => fallback }));
jest.mock('@/core/theme', () => ({ Text: 'Text' }));
jest.mock('../i18n/register', () => ({ ht: (_key: string, fallback: string) => fallback }));
jest.mock('../components/LeagueHeader', () => ({ LeagueHeader: () => null }));
jest.mock('../components/MatchCard', () => ({ MatchCard: () => null }));

import { TodayMatchesList } from '../screens/TodayMatchesList';

test('keeps restore pending after a failed anchor until the fallback position is observed', () => {
  const clear = jest.fn();
  const frame = jest.spyOn(global, 'requestAnimationFrame').mockImplementation((callback) => { callback(0); return 1; });
  const model = {
    selectedDateKey: '2026-01-01', selectedFilter: 'all',
    sortedEntries: [{ leagueId: '8', matches: [{ id: 'm1' }] }],
    isCollapsed: () => false,
    returnSnapshot: { matchId: 'm1', ids: 'old', offset: 200 },
    clearReturnSnapshot: clear,
    q: { loading: false, hasData: true },
    scrollOffsetRef: { current: 0 }, scrolledRef: { current: false },
    styles: {}, todaySummary: [], refreshing: false, onRefresh: jest.fn(),
  };
  try {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => { tree = create(<TodayMatchesList model={model as never} />); });
    const list = tree.root.findByType('SectionList' as never);
    expect(mockLocation).toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    act(() => { list.props.onScrollToIndexFailed(); });
    expect(mockScroll).toHaveBeenCalledWith({ y: 0, animated: false });
    expect(clear).not.toHaveBeenCalled();
    act(() => { list.props.onScroll({ nativeEvent: { contentOffset: { y: 0 } } }); });
    expect(clear).toHaveBeenCalledTimes(1);
    act(() => { tree.unmount(); });
  } finally { frame.mockRestore(); }
});

test('ends an unconfirmed restore when native scroll emits no event', () => {
  jest.useFakeTimers();
  const clear = jest.fn();
  const frame = jest.spyOn(global, 'requestAnimationFrame').mockImplementation((callback) => { callback(0); return 1; });
  const model = {
    selectedDateKey: '2026-01-01', selectedFilter: 'all',
    sortedEntries: [{ leagueId: '8', matches: [{ id: 'm1' }] }], isCollapsed: () => false,
    returnSnapshot: { matchId: 'm1', ids: 'm1', offset: 0 }, clearReturnSnapshot: clear,
    q: { loading: false, hasData: true }, scrollOffsetRef: { current: 0 }, scrolledRef: { current: false },
    styles: {}, todaySummary: [], refreshing: false, onRefresh: jest.fn(),
  };
  try {
    act(() => { create(<TodayMatchesList model={model as never} />); });
    expect(clear).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(2000); });
    expect(clear).toHaveBeenCalledTimes(1);
  } finally { frame.mockRestore(); jest.useRealTimers(); }
});

test('retains a snapshot through a long load and attempts restore once data arrives', () => {
  jest.useFakeTimers();
  mockScroll.mockClear();
  const clear = jest.fn();
  const frame = jest.spyOn(global, 'requestAnimationFrame').mockImplementation((callback) => { callback(0); return 1; });
  const model = {
    selectedDateKey: '2026-01-01', selectedFilter: 'all',
    sortedEntries: [{ leagueId: '8', matches: [{ id: 'm1' }] }], isCollapsed: () => false,
    returnSnapshot: { matchId: 'm1', ids: 'm1', offset: 200 }, clearReturnSnapshot: clear,
    q: { loading: true, hasData: false }, scrollOffsetRef: { current: 0 }, scrolledRef: { current: false },
    styles: {}, todaySummary: [], refreshing: false, onRefresh: jest.fn(),
  };
  try {
    let tree!: TestRenderer.ReactTestRenderer;
    act(() => { tree = create(<TodayMatchesList model={model as never} />); });
    act(() => { jest.advanceTimersByTime(5000); });
    expect(clear).not.toHaveBeenCalled();
    expect(mockScroll).not.toHaveBeenCalled();
    act(() => { tree.update(<TodayMatchesList model={{ ...model, q: { loading: false, hasData: true } } as never} />); });
    expect(mockScroll).toHaveBeenCalledWith({ y: 200, animated: false });
    expect(clear).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(2000); });
    expect(clear).toHaveBeenCalledTimes(1);
    act(() => { tree.unmount(); });
  } finally { frame.mockRestore(); jest.useRealTimers(); }
});
