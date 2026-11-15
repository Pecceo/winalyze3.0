import { act, render } from '@testing-library/react-native';
import React, { useState } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View } from 'react-native';

import { theme as appTheme } from '@/core/theme';
import { useLeagueTabScroll } from '@/shared/hooks/useLeagueTabScroll';

import { LeagueProvider, type LeagueContextValue } from '../LeagueContext';
import { LeagueTabFrame } from '../LeagueTabFrame';

afterEach(() => jest.useRealTimers());

let mockFocusCallback: (() => () => void) | undefined;
let mockFocusCleanup: (() => void) | undefined;

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => () => void) => {
    const { useEffect } = jest.requireActual('react');
    mockFocusCallback = callback;
    useEffect(() => {
      const cleanup = callback();
      mockFocusCleanup = cleanup;
      return () => {
        cleanup();
        if (mockFocusCleanup === cleanup) mockFocusCleanup = undefined;
      };
    }, [callback]);
  },
}));

it('preserves the container, resets child local state on season commit, and keeps a scrolled header compact on focus', () => {
  jest.useFakeTimers();
  let mounts = 0;
  function Child() {
    const [instance] = useState(() => ++mounts);
    return (
      <ScrollView {...useLeagueTabScroll()} testID="list">
        <Text>{instance}</Text>
      </ScrollView>
    );
  }
  const report = jest.fn();
  const settle = jest.fn();
  const base: LeagueContextValue = {
    leagueId: '384',
    loading: false,
    error: null,
    leagueData: {
      id: '384',
      name: 'Serie A',
      country: 'Italy',
      logo: null,
      countryFlag: null,
      season: 1,
    },
    headerScroll: {
      settle,
      report,
      progress: new Animated.Value(0),
      collapsed: false,
      reduceMotion: false,
    },
  };
  const tree = (season: number) => (
    <LeagueProvider value={{ ...base, leagueData: { ...base.leagueData!, season } }}>
      <LeagueTabFrame>
        <Child />
      </LeagueTabFrame>
    </LeagueProvider>
  );
  const screen = render(tree(1));
  const frameLayers = screen.UNSAFE_getAllByType(View).slice(0, 2);
  expect(frameLayers).toHaveLength(2);
  expect(frameLayers.map((layer) => StyleSheet.flatten(layer.props.style).backgroundColor)).toEqual(
    [appTheme.colors.transparent, appTheme.colors.transparent],
  );
  expect(report).toHaveBeenLastCalledWith(0, true, false, 0, false, false);
  expect(screen.getByText('1')).toBeTruthy();
  act(() => screen.getByTestId('list').props.onScrollBeginDrag());
  act(() =>
    screen.getByTestId('list').props.onScroll({
      nativeEvent: {
        contentOffset: { y: 120 },
        contentSize: { height: 1000, width: 300 },
        layoutMeasurement: { height: 500, width: 300 },
      },
    }),
  );
  expect(report).toHaveBeenLastCalledWith(120, false, true, 500, false, true);
  act(() => screen.getByTestId('list').props.onScrollEndDrag());
  screen.rerender(tree(1));
  expect(mounts).toBe(1);
  screen.rerender(tree(2));
  expect(screen.getByText('2')).toBeTruthy();
  expect(report.mock.calls.at(-1)?.[0]).toBe(0);
  expect(report.mock.calls.at(-1)?.[1]).toBe(true);
  act(() => jest.advanceTimersByTime(200));
  expect(settle).not.toHaveBeenCalled();
  act(() => screen.getByTestId('list').props.onScrollBeginDrag());
  act(() =>
    screen.getByTestId('list').props.onScroll({
      nativeEvent: {
        contentOffset: { y: 80 },
        contentSize: { height: 1000, width: 300 },
        layoutMeasurement: { height: 500, width: 300 },
      },
    }),
  );
  expect(report).toHaveBeenLastCalledWith(80, false, true, 500, false, true);
  act(() => {
    mockFocusCleanup?.();
    mockFocusCleanup = mockFocusCallback?.();
  });
  expect(report).toHaveBeenLastCalledWith(80, true, false, 500, false, true);
});
