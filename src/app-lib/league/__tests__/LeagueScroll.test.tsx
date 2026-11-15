import { act, render, renderHook, waitFor } from '@testing-library/react-native';
import React from 'react';
import { AccessibilityInfo, ScrollView } from 'react-native';

import { LeagueTabScrollContext, useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

import { advanceLeagueCollapse, useLeagueHeaderScroll } from '../useLeagueHeaderScroll';

describe('APP-08 scroll contract', () => {
  it('progressively collapses down and expands up without requiring a return to top', () => {
    expect(advanceLeagueCollapse(100, 148, 0)).toBe(0.5);
    expect(advanceLeagueCollapse(148, 196, 0.5)).toBe(1);
    expect(advanceLeagueCollapse(196, 148, 1)).toBe(0.5);
    expect(advanceLeagueCollapse(148, 0, 0.5)).toBe(0);
    expect(advanceLeagueCollapse(150, 151, 0.5)).toBe(0.5);
  });

  it('ignores layout-driven scroll, resets on focus, and simplifies reduced motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(true));
    act(() => result.current.report(70));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(0, false, false));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(70, true));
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

  it('settles a short upward gesture fully expanded, even away from the top', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const { result } = renderHook(useLeagueHeaderScroll);
    await waitFor(() => expect(result.current.reduceMotion).toBe(true));
    act(() => result.current.report(120));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.report(115));
    expect(result.current.collapsed).toBe(true);
    act(() => result.current.settle());
    await waitFor(() => expect(result.current.collapsed).toBe(false));
    jest.restoreAllMocks();
  });
});
