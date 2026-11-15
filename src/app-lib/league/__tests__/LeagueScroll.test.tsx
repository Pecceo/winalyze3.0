import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, Animated, ScrollView } from 'react-native';

import {
  canRevealLeagueHeader,
  LeagueTabScrollContext,
  useLeagueTabScroll,
} from '@/shared/hooks/useLeagueTabScroll';

import { advanceLeagueCollapse, useLeagueHeaderScroll } from '../useLeagueHeaderScroll';

describe('APP-08 scroll contract', () => {
  it('collapses while scrolling down and stays compact while returning until the top', () => {
    expect(advanceLeagueCollapse(100, 148, 0)).toBe(0.5);
    expect(advanceLeagueCollapse(148, 196, 0.5)).toBe(1);
    expect(advanceLeagueCollapse(196, 148, 1)).toBe(1);
    expect(advanceLeagueCollapse(40, 35, 0.4)).toBe(0.4);
    expect(advanceLeagueCollapse(148, 0, 0.5)).toBe(0);
    expect(advanceLeagueCollapse(148, 2, 1)).toBe(0);
    expect(advanceLeagueCollapse(150, 151, 0.5)).toBe(0.5);
  });

  it('keeps a focused scrolled tab compact, opens at top, and simplifies reduced motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(true));
    act(() => result.current.report(70));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(0, false, false));
    expect(result.current.collapsed).toBe(false);
    act(() => result.current.report(150));
    act(() => result.current.report(80, false, false));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(0, false, false));
    expect(result.current.collapsed).toBe(false);
    act(() => result.current.report(70, true));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(0, true));
    expect(result.current.collapsed).toBe(false);
    jest.restoreAllMocks();
  });

  it('tags native user gestures while keeping standalone surfaces optional', () => {
    function Surface() {
      return <ScrollView {...useLeagueTabScroll()} testID="surface" />;
    }
    const write = jest.fn();
    const screen = render(
      <LeagueTabScrollContext.Provider value={{ read: () => 0, write }}>
        <Surface />
      </LeagueTabScrollContext.Provider>,
    );
    const surface = screen.getByTestId('surface');
    const event = {
      nativeEvent: {
        contentOffset: { y: 50 },
        contentSize: { height: 500, width: 300 },
        layoutMeasurement: { height: 400, width: 300 },
      },
    };
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, false, 100, false, false);
    act(() => surface.props.onScrollBeginDrag());
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, true, 100, false, false);
    act(() => surface.props.onScrollEndDrag());
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, false, 100, false, false);
    act(() => surface.props.onScrollBeginDrag());
    act(() =>
      surface.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 130 },
          contentSize: { height: 500, width: 300 },
          layoutMeasurement: { height: 400, width: 300 },
        },
      }),
    );
    expect(write).toHaveBeenLastCalledWith(130, true, 100, true, false);
    act(() => surface.props.onScrollEndDrag());
    act(() => surface.props.onMomentumScrollBegin());
    act(() =>
      surface.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 90 },
          contentSize: { height: 500, width: 300 },
          layoutMeasurement: { height: 400, width: 300 },
        },
      }),
    );
    expect(write).toHaveBeenLastCalledWith(90, true, 100, true, false);
    act(() => surface.props.onScrollBeginDrag());
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, true, 100, false, false);
    const standalone = render(<Surface />);
    expect(standalone.getByTestId('surface').props.onScroll).toBeUndefined();
  });

  it('keeps bottom-bounce protection through a noninteractive return until a new drag', () => {
    jest.useFakeTimers();
    function Surface() {
      return <ScrollView {...useLeagueTabScroll()} testID="surface" />;
    }
    const write = jest.fn();
    const screen = render(
      <LeagueTabScrollContext.Provider value={{ read: () => 0, write }}>
        <Surface />
      </LeagueTabScrollContext.Provider>,
    );
    const surface = screen.getByTestId('surface');
    const emit = (y: number) =>
      surface.props.onScroll({
        nativeEvent: {
          contentOffset: { y },
          contentSize: { height: 500, width: 300 },
          layoutMeasurement: { height: 400, width: 300 },
        },
      });

    act(() => surface.props.onScrollBeginDrag());
    act(() => emit(130));
    expect(write).toHaveBeenLastCalledWith(130, true, 100, true, false);
    act(() => surface.props.onScrollEndDrag());
    act(() => surface.props.onMomentumScrollBegin());
    act(() => emit(110));
    act(() => surface.props.onMomentumScrollEnd());
    act(() => jest.advanceTimersByTime(101));
    act(() => emit(50)); // a status-bar/programmatic return is not a new drag
    expect(write).toHaveBeenLastCalledWith(50, false, 100, true, false);
    act(() => emit(0)); // top is still handled; intermediate reveal was suppressed
    expect(write).toHaveBeenLastCalledWith(0, false, 100, true, false);
    act(() => surface.props.onScrollBeginDrag());
    act(() => emit(50));
    expect(write).toHaveBeenLastCalledWith(50, true, 100, false, false);
    jest.useRealTimers();
  });

  it('settles compact away from the top and expands only after reaching the top', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(true));
    act(() => result.current.report(120));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(115));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.settle());
    await waitFor(() => expect(result.current.collapsed).toBe(true));
    act(() => result.current.report(0));
    await waitFor(() => expect(result.current.collapsed).toBe(false));
    jest.restoreAllMocks();
  });

  it('ignores bottom bounce offsets for header expansion', () => {
    expect(advanceLeagueCollapse(900, 930, 1)).toBe(1);
    expect(advanceLeagueCollapse(930, 915, 1)).toBe(1);
    expect(advanceLeagueCollapse(915, 895, 1)).toBe(1);
  });

  it('reverses collapse through the top zone only when the surface has enough scroll range', () => {
    expect(advanceLeagueCollapse(150, 96, 1, true)).toBe(1);
    expect(advanceLeagueCollapse(96, 50, 1, true)).toBe(50 / 96);
    expect(advanceLeagueCollapse(50, 25, 50 / 96, true)).toBe(25 / 96);
    expect(advanceLeagueCollapse(25, 0, 25 / 96, true)).toBe(0);
    expect(advanceLeagueCollapse(60, 40, 1, false)).toBe(1);
  });

  it('separates equal top and bottom safety bands by the full 112dp header change', () => {
    for (const maxOffset of [95, 96, 97, 105, 191, 192, 287, 303]) {
      expect(canRevealLeagueHeader(maxOffset)).toBe(false);
    }
    expect(canRevealLeagueHeader(304)).toBe(true);
  });

  it('keeps the compact header closed during small non-overscrolling bottom rebounds', () => {
    expect(advanceLeagueCollapse(304, 286, 1, true)).toBe(1);
    expect(advanceLeagueCollapse(286, 260, 1, true)).toBe(1);
  });

  it('animates a short surface open at top and does not restart for repeated zero offsets', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const start = jest.fn();
    jest.spyOn(Animated, 'timing').mockReturnValue({ start } as never);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(false));
    const stopAnimation = jest.spyOn(result.current.progress, 'stopAnimation');

    act(() => result.current.report(60, true, false, 60));
    act(() => result.current.report(0, false, true, 60));
    act(() => result.current.report(0, false, true, 60));

    expect(start).toHaveBeenCalledTimes(1);
    expect(stopAnimation).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('keeps a short surface compact while bottom overscroll is bouncing back', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(false));
    act(() => result.current.report(60, true, false, 60));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(62, false, true, 60, true));
    act(() => result.current.report(40, false, true, 60, true));
    expect(result.current.collapsed).toBe(true);
    jest.restoreAllMocks();
  });

  it('does not reopen or flicker while offsets oscillate around the top threshold', () => {
    expect(advanceLeagueCollapse(4, 3, 1)).toBe(1);
    expect(advanceLeagueCollapse(3, 2, 1)).toBe(0);
    expect(advanceLeagueCollapse(2, 3, 0)).toBe(0);
    expect(advanceLeagueCollapse(3, 4, 0)).toBe(0);
    expect(advanceLeagueCollapse(4, 6, 0)).toBe(2 / 96);
  });

  it('does not cancel a pending collapse snap for noninteractive offsets away from the top', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const start = jest.fn();
    jest.spyOn(Animated, 'timing').mockReturnValue({ start } as never);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(false));
    const stopAnimation = jest.spyOn(result.current.progress, 'stopAnimation');

    act(() => result.current.report(40));
    act(() => result.current.report(38));
    act(() => result.current.settle());
    act(() => result.current.report(39, false, false));

    expect(start).toHaveBeenCalledTimes(1);
    expect(stopAnimation).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  it('cancels a pending collapse snap and expands on a noninteractive return to top', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const start = jest.fn();
    jest.spyOn(Animated, 'timing').mockReturnValue({ start } as never);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(false));
    const stopAnimation = jest.spyOn(result.current.progress, 'stopAnimation');

    act(() => result.current.report(40));
    act(() => result.current.report(38));
    act(() => result.current.settle());
    act(() => result.current.report(0, false, false));

    expect(stopAnimation).toHaveBeenCalledTimes(1);
    expect(result.current.collapsed).toBe(false);
    jest.restoreAllMocks();
  });

  it('applies scroll-linked progress to noninteractive top-zone events', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    const start = jest.fn();
    const timing = jest.spyOn(Animated, 'timing').mockReturnValue({ start } as never);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(false));
    let displayed = 0;
    const listener = result.current.progress.addListener(({ value }) => {
      displayed = value;
    });

    act(() => result.current.report(150, false, false, 500));
    act(() => result.current.report(80, false, false, 500));
    expect(displayed).toBeCloseTo(80 / 96);
    act(() => result.current.report(50, false, false, 500));
    expect(displayed).toBeCloseTo(50 / 96);
    act(() => result.current.report(0, false, false, 500));
    expect(timing).toHaveBeenLastCalledWith(
      result.current.progress,
      expect.objectContaining({ toValue: 0 }),
    );
    result.current.progress.removeListener(listener);
    jest.restoreAllMocks();
  });

  it('keeps reveal eligibility stable while the animated viewport changes', () => {
    function Surface() {
      return <ScrollView {...useLeagueTabScroll()} testID="surface" />;
    }
    const write = jest.fn();
    const screen = render(
      <LeagueTabScrollContext.Provider value={{ read: () => 0, write }}>
        <Surface />
      </LeagueTabScrollContext.Provider>,
    );
    const surface = screen.getByTestId('surface');
    const emit = (y: number, viewportHeight: number) =>
      surface.props.onScroll({
        nativeEvent: {
          contentOffset: { y },
          contentSize: { height: 1004, width: 300 },
          layoutMeasurement: { height: viewportHeight, width: 300 },
        },
      });

    act(() => emit(150, 700)); // compact sample: maxOffset 304, eligible
    expect(write).toHaveBeenLastCalledWith(150, false, 304, false, true);
    act(() => emit(80, 800)); // header viewport changes; cached decision holds
    expect(write).toHaveBeenLastCalledWith(80, false, 204, false, true);
    act(() =>
      surface.props.onScroll({
        nativeEvent: {
          contentOffset: { y: 80 },
          contentSize: { height: 700, width: 300 },
          layoutMeasurement: { height: 800, width: 300 },
        },
      }),
    ); // genuine content/filter change is reclassified conservatively
    expect(write).toHaveBeenLastCalledWith(80, false, 0, true, false);
  });
});
