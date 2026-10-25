import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { FlatList, StyleSheet } from 'react-native';

import { LeagueCarousel } from '../components/LeagueCarousel';

const mockPush = jest.fn();
let mockCardSize = 140;
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('../hooks/useHomeTokens', () => ({
  useHomeTokens: () => ({
    layout: {
      pagePadding: 16,
      cardSize: mockCardSize,
      cardSpacing: 12,
      snapInterval: mockCardSize + 12,
    },
  }),
}));

it('preserves order, snap, native focus, IDs and route tap while reserving the full glow', () => {
  const leagues = [
    { id: '85', name: 'DB second division', country: 'DB country' },
    { id: '82', name: 'DB first division' },
  ];
  const view = render(<LeagueCarousel leagues={leagues} testIDPrefix="home.favoriteLeague." />);
  const list = view.UNSAFE_getByType(FlatList);
  expect(list.props.data).toBe(leagues);
  expect(list.props.removeClippedSubviews).toBe(false);
  expect(list.props.snapToInterval).toBe(152);
  expect(list.props.snapToAlignment).toBe('start');
  expect(list.props.scrollEventThrottle).toBe(16);
  const padding = StyleSheet.flatten(list.props.contentContainerStyle);
  expect(padding.paddingVertical).toBeGreaterThanOrEqual(140 * 0.14 + 2);
  expect(padding.paddingHorizontal).toBeGreaterThanOrEqual(140 * 0.14 + 2);
  fireEvent.press(view.getByTestId('home.favoriteLeague.85'));
  expect(mockPush).toHaveBeenCalledWith({ pathname: '/league', params: { id: '85' } });
});

it('uses the authorized 120 dp minimum on narrow phones and updates the snap distance', () => {
  mockCardSize = 93;
  try {
    const view = render(<LeagueCarousel leagues={[{ id: '8', name: 'Premier League' }]} />);
    const list = view.UNSAFE_getByType(FlatList);
    expect(list.props.snapToInterval).toBe(132);
    expect(StyleSheet.flatten(view.getByTestId('home.league.8').props.style)).toMatchObject({
      width: 120,
      height: 120,
    });
  } finally {
    mockCardSize = 140;
  }
});
