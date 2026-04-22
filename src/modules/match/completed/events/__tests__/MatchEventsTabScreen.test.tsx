import { render } from '@testing-library/react-native';
import React from 'react';

import { track } from '@/core/analytics';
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
const mockedTrack = track as jest.Mock;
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

const emptySections = {
  first: [],
  second: [],
  extraFirst: [],
  extraSecond: [],
  shootout: [],
};

describe('screens/MatchEventsTabScreen', () => {
  beforeEach(() => {
    mockedTrack.mockClear();
  });

  afterEach(() => {
    mockedUseMatchEvents.mockReset();
    mockedIsMatchCompletedEventsEnabled.mockReset();
  });

  test('renders loading state', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(true);
    mockedUseMatchEvents.mockReturnValue({
      data: [],
      error: null,
      errorCode: null,
      isLoading: true,
      isError: false,
      refetch: jest.fn(),
      sections: emptySections,
      status: null,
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
      error: null,
      errorCode: null,
      isLoading: false,
      isError: false,
      sections: emptySections,
      refetch: jest.fn(),
      status: 'empty',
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
      error: null,
      errorCode: null,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      sections: { ...emptySections, first: [baseEvent, hiddenEvent] },
      status: 'success',
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText, queryByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('M. Rossi')).toBeTruthy();
    expect(queryByText('Hidden Player')).toBeNull();
  });

  test('renders explicit empty state only for empty contract status', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(true);
    mockedUseMatchEvents.mockReturnValue({
      data: [],
      error: null,
      errorCode: null,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      sections: emptySections,
      status: 'empty',
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText, queryByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('Nessun evento disponibile')).toBeTruthy();
    expect(queryByText('Si e verificato un errore')).toBeNull();
  });

  test('renders explicit error state for technical failures', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(true);
    mockedUseMatchEvents.mockReturnValue({
      data: [],
      error: new Error('boom'),
      errorCode: 'fetch',
      isLoading: false,
      isError: true,
      refetch: jest.fn(),
      sections: emptySections,
      status: 'error',
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText, queryByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('Si è verificato un errore')).toBeTruthy();
    expect(getByText('Riprova')).toBeTruthy();
    expect(queryByText('Nessun evento disponibile')).toBeNull();
    expect(mockedTrack).toHaveBeenCalledWith(
      'Match.Completed.Events.Error',
      expect.objectContaining({
        fixtureId: 'f1',
        code: 'fetch',
        message: 'boom',
      }),
    );
  });

  test('renders extra-time and shootout section headers in display order', () => {
    mockedIsMatchCompletedEventsEnabled.mockReturnValue(true);
    const extraFirst: RawEvent = { ...baseEvent, id: 2, minute: 100 };
    const extraSecond: RawEvent = { ...baseEvent, id: 3, minute: 120 };
    const shootout: RawEvent = {
      ...baseEvent,
      id: 4,
      minute: 1,
      type: { id: 23, name: 'Penalty Shootout Goal' },
    };

    mockedUseMatchEvents.mockReturnValue({
      data: [baseEvent, extraFirst, extraSecond, shootout],
      error: null,
      errorCode: null,
      isLoading: false,
      isError: false,
      refetch: jest.fn(),
      sections: {
        ...emptySections,
        first: [baseEvent],
        extraFirst: [extraFirst],
        extraSecond: [extraSecond],
        shootout: [shootout],
      },
      status: 'success',
    } as unknown as ReturnType<typeof useMatchEvents>);

    const { getByText } = render(
      <MatchEventsTabScreen fixtureId="f1" home_team_id="H" away_team_id="A" />,
    );

    expect(getByText('Primo tempo supplementare')).toBeTruthy();
    expect(getByText('Secondo tempo supplementare')).toBeTruthy();
    expect(getByText('Calci di rigore')).toBeTruthy();
  });
});
