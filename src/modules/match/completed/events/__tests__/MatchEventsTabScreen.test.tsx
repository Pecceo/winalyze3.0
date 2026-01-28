import { render } from '@testing-library/react-native';
import React from 'react';

import { isMatchCompletedEventsEnabled } from '@/core/flags';

import { useMatchEvents } from '../hooks/useMatchEvents';
import { MatchEventsTabScreen } from '../screens/MatchEventsTabScreen';
import type { RawEvent } from '../types';

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));
jest.mock('@/core/flags', () => ({ isMatchCompletedEventsEnabled: jest.fn(() => true) }));
type VirtualListMockProps<ItemT> = {
  data?: ReadonlyArray<ItemT> | null;
  renderItem: (info: { item: ItemT; index: number }) => React.ReactElement | null;
  keyExtractor?: (item: ItemT, index: number) => string;
};

jest.mock('@/shared/list/VirtualList', () => {
  const React = jest.requireActual('react');
  return {
    VirtualList: <ItemT,>({ data, renderItem, keyExtractor }: VirtualListMockProps<ItemT>) =>
      (data ?? []).map((item, index) => (
        <React.Fragment key={keyExtractor ? keyExtractor(item, index) : `virtual-${index}`}>
          {renderItem({ item, index })}
        </React.Fragment>
      )),
  };
});
jest.mock('../hooks/useMatchEvents', () => ({
  useMatchEvents: jest.fn(),
}));

const mockedUseMatchEvents = useMatchEvents as jest.MockedFunction<typeof useMatchEvents>;
const mockedIsMatchCompletedEventsEnabled = isMatchCompletedEventsEnabled as jest.MockedFunction<
  typeof isMatchCompletedEventsEnabled
>;

const baseEvent: RawEvent = {
  id: 1,
  fixture_id: 'f1',
  minute: 12,
  type: { id: 14, name: 'Goal' },
  player: { id: 'p1', name: 'Mario Rossi', display_name: 'Mario Rossi', team_id: 'H' },
  related_player: null,
  player_id: 'p1',
};

describe('screens/MatchEventsTabScreen', () => {
  afterEach(() => {
    mockedUseMatchEvents.mockReset();
    mockedIsMatchCompletedEventsEnabled.mockReset();
  });

  test('renders loading state', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(true);
    mockedUseMatchEvents.mockReturnValue({
      data: [],
      isLoading: true,
      isError: false,
      sections: { first: [], second: [] },
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('Caricamento eventi...')).toBeTruthy();
  });

  test('renders disabled state when feature flag is off', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(false);
    mockedUseMatchEvents.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      sections: { first: [], second: [] },
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('Eventi')).toBeTruthy();
  });

  test('filters out events with null player_id', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(true);
    const hiddenEvent: RawEvent = {
      ...baseEvent,
      id: 2,
      player_id: null,
      player: { id: 'p2', name: 'Hidden Player', display_name: 'Hidden Player', team_id: 'H' },
    };

    mockedUseMatchEvents.mockReturnValue({
      data: [baseEvent, hiddenEvent],
      isLoading: false,
      isError: false,
      sections: { first: [baseEvent, hiddenEvent], second: [] },
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText, queryByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('M. Rossi')).toBeTruthy();
    expect(queryByText('Hidden Player')).toBeNull();
  });
});
