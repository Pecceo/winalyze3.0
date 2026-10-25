import { act, fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { ScrollView, Text } from 'react-native';

import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';

import { MatchProvider, useMatchContext } from '../MatchContext';
import { MatchTabFrame } from '../MatchTabFrame';

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const { useEffect } = jest.requireActual('react');
    useEffect(callback, [callback]);
  },
}));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: () => null }));
jest.mock('@/core/theme', () => ({
  useAppTheme: () => ({ colors: { matchBrand: '#000000', transparent: 'transparent' } }),
}));

const value = {
  matchId: '42',
  isFinished: true,
  loading: false,
  matchData: null,
  matchEvents: { home: [], away: [] },
  penaltyShootout: { home: [], away: [] },
  prematchMarketFamily: null,
  setPrematchMarketFamily: jest.fn(),
};

function Surface() {
  const scroll = useMatchTabScroll();
  const match = useMatchContext();
  return (
    <>
      <Text>{match?.headerCollapsed ? 'compact' : 'expanded'}</Text>
      <ScrollView testID="scroll" {...scroll} />
    </>
  );
}
function Screen({ tab = 'events', fixture = '42' }: { tab?: string; fixture?: string }) {
  return (
    <MatchProvider key={fixture} value={{ ...value, matchId: fixture }}>
      <MatchTabFrame key={tab} tabKey={tab}>
        <Surface />
      </MatchTabFrame>
    </MatchProvider>
  );
}
const scrollTo = (screen: ReturnType<typeof render>, y: number) => {
  act(() =>
    fireEvent.scroll(screen.getByTestId('scroll'), { nativeEvent: { contentOffset: { x: 0, y } } }),
  );
};

describe('Match tab scroll coordination', () => {
  it('does not add native scroll props without a bridge', () => {
    const standalone = render(<Surface />);
    const props = standalone.getByTestId('scroll').props;
    expect(props).not.toHaveProperty('contentOffset');
    expect(props).not.toHaveProperty('onScroll');
    expect(props).not.toHaveProperty('scrollEventThrottle');
    standalone.unmount();

    const adhocFrame = render(
      <MatchProvider value={value}>
        <MatchTabFrame>
          <Surface />
        </MatchTabFrame>
      </MatchProvider>,
    );
    const adhocProps = adhocFrame.getByTestId('scroll').props;
    expect(adhocProps).not.toHaveProperty('contentOffset');
    expect(adhocProps).not.toHaveProperty('onScroll');
    expect(adhocProps).not.toHaveProperty('scrollEventThrottle');
  });
  it('adds native scroll props inside a focused Match tab', () => {
    const screen = render(<Screen />);
    const props = screen.getByTestId('scroll').props;
    expect(props.contentOffset).toEqual({ x: 0, y: 0 });
    expect(props.onScroll).toEqual(expect.any(Function));
    expect(props.scrollEventThrottle).toBe(32);
  });
  it('collapses with hysteresis and expands on return to the top', () => {
    const screen = render(<Screen />);
    scrollTo(screen, 90);
    expect(screen.getByText('compact')).toBeTruthy();
    scrollTo(screen, 40);
    expect(screen.getByText('compact')).toBeTruthy();
    scrollTo(screen, 0);
    expect(screen.getByText('expanded')).toBeTruthy();
  });
  it('restores each tab independently and clears positions for a different fixture', () => {
    const screen = render(<Screen />);
    scrollTo(screen, 140);
    screen.rerender(<Screen tab="statistics" />);
    expect(screen.getByText('expanded')).toBeTruthy();
    scrollTo(screen, 30);
    screen.rerender(<Screen />);
    expect(screen.getByTestId('scroll').props.contentOffset.y).toBe(140);
    expect(screen.getByText('compact')).toBeTruthy();
    screen.rerender(<Screen fixture="99" />);
    expect(screen.getByTestId('scroll').props.contentOffset.y).toBe(0);
    expect(screen.getByText('expanded')).toBeTruthy();
  });
});
