import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, Animated, ScrollView } from 'react-native';

import { LeagueTabScrollContext, useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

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
    const event = { nativeEvent: { contentOffset: { y: 50 } } };
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, false);
    act(() => surface.props.onScrollBeginDrag());
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, true);
    act(() => surface.props.onScrollEndDrag());
    act(() => surface.props.onScroll(event));
    expect(write).toHaveBeenLastCalledWith(50, false);
    const standalone = render(<Surface />);
    expect(standalone.getByTestId('surface').props.onScroll).toBeUndefined();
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
});
