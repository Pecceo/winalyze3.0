import { act, render } from '@testing-library/react-native';
import React, { useContext, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import * as Worklets from 'react-native-worklets';

import { theme as appTheme } from '@/core/theme';
import { LeagueTabScrollContext } from '@/shared/hooks/useLeagueTabScroll';

import { LeagueProvider, type LeagueContextValue } from '../LeagueContext';
import { LeagueTabFrame } from '../LeagueTabFrame';

let mockFocusCleanup: (() => void) | undefined;
let mockFocusCallback: (() => () => void) | undefined;
const mockScheduledUiCallbacks: Array<() => void> = [];

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => () => void) => {
    const { useEffect } = jest.requireActual('react');
    mockFocusCallback = callback;
    useEffect(() => {
      const cleanup = callback();
      mockFocusCleanup = cleanup;
      return cleanup;
    }, [callback]);
  },
}));

beforeEach(() => {
  mockScheduledUiCallbacks.length = 0;
  mockFocusCleanup = undefined;
  mockFocusCallback = undefined;
});

function shared<T>(value: T) {
  return { value } as SharedValue<T>;
}

it('preserves the container and resets child local state on season commit', () => {
  let mounts = 0;
  function Child() {
    const [instance] = useState(() => ++mounts);
    return <Text>{instance}</Text>;
  }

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
      progress: shared(0),
      reduceMotionValue: shared(false),
      settling: shared(false),
      settleTarget: shared<number | null>(null),
      settleGeneration: shared(0),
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
  expect(screen.getByText('1')).toBeTruthy();
  screen.rerender(tree(1));
  expect(mounts).toBe(1);
  screen.rerender(tree(2));
  expect(screen.getByText('2')).toBeTruthy();
});

it('ignores a queued focus callback after the frame has already blurred', () => {
  const scheduleSpy = jest.spyOn(Worklets, 'scheduleOnUI').mockImplementation((worklet, ...args) => {
    mockScheduledUiCallbacks.push(() => worklet(...args));
  });
  let frameFocus: SharedValue<boolean> | undefined;
  let frameOffset: SharedValue<number> | undefined;
  let allowReveal: SharedValue<boolean | null> | undefined;
  let headerProgress: SharedValue<number> | undefined;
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
      progress: shared(0),
      reduceMotionValue: shared(false),
      settling: shared(false),
      settleTarget: shared<number | null>(null),
      settleGeneration: shared(0),
      collapsed: false,
      reduceMotion: false,
    },
  };
  function Child() {
    const frame = useContext(LeagueTabScrollContext);
    frameFocus = frame?.focused;
    frameOffset = frame?.offset;
    allowReveal = frame?.allowTopReveal;
    headerProgress = frame?.progress;
    return null;
  }

  const screen = render(
    <LeagueProvider value={base}>
      <LeagueTabFrame>
        <Child />
      </LeagueTabFrame>
    </LeagueProvider>,
  );

  expect(mockScheduledUiCallbacks).toHaveLength(1);
  frameOffset!.value = 150;
  allowReveal!.value = true;
  const staleFocus = mockScheduledUiCallbacks[0];
  act(() => mockFocusCleanup?.());
  expect(frameFocus?.value).toBe(false);

  const nextCleanup = mockFocusCallback?.();
  expect(mockScheduledUiCallbacks).toHaveLength(2);
  act(() => staleFocus());
  expect(frameFocus?.value).toBe(false);
  act(() => mockScheduledUiCallbacks[1]());
  expect(frameFocus?.value).toBe(true);
  expect(frameOffset?.value).toBe(150);
  expect(headerProgress?.value).toBe(1);

  act(() => nextCleanup?.());
  screen.unmount();
  scheduleSpy.mockRestore();
});
