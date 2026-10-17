import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { ValuebetList } from '../components/ValuebetList';
import type { WinAiValuebetRow } from '../services/schemas';

jest.mock('../components/ValuebetControls', () => {
  const ReactLocal = jest.requireActual('react');
  const { Pressable, Text, View } = jest.requireActual('react-native');
  return {
    ValuebetControls: (props: {
      dateOptions: Array<{ key: string }>;
      league: string;
      leagues: string[];
      onLeagueChange: (value: string) => void;
      onTimeRangeChange: (value: string) => void;
      timeRange: string;
    }) =>
      ReactLocal.createElement(
        View,
        null,
        ReactLocal.createElement(Text, { testID: 'selected-league' }, props.league),
        ReactLocal.createElement(Text, { testID: 'selected-time-range' }, props.timeRange),
        ReactLocal.createElement(Pressable, {
          testID: 'select-first-league',
          onPress: () => props.onLeagueChange(props.leagues[0] ?? 'all'),
        }),
        ReactLocal.createElement(Pressable, {
          testID: 'select-first-date',
          onPress: () => props.onTimeRangeChange(props.dateOptions[0]?.key ?? 'all'),
        }),
      ),
  };
});
jest.mock('../components/ValuebetRow', () => {
  const ReactLocal = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  return {
    ValuebetRow: ({ row }: { row: { id: string } }) => ReactLocal.createElement(Text, null, row.id),
  };
});
jest.mock('../i18n/register', () => ({
  hw: (_key: string, fallback?: string) => fallback ?? _key,
}));

const makeRow = (id: string, leagueName: string, kickoffAt: string): WinAiValuebetRow => ({
  id,
  fixtureId: Number(id),
  leagueId: 10,
  marketId: 20,
  oddId: null,
  marketKey: 'match_total_shots',
  selectionKey: 'over',
  total: 2.5,
  odd: 2,
  outcome: 'pending',
  createdAt: kickoffAt,
  kickoffAt,
  fixtureLabel: 'Alpha vs Beta',
  homeTeam: 'Alpha',
  awayTeam: 'Beta',
  homeTeamLogo: null,
  awayTeamLogo: null,
  leagueName,
  leagueLogo: null,
  leagueCountryFlag: null,
  marketLabel: 'Shots',
  calibrationRunId: 2,
  modelProbability: 0.7,
  expectedValue: 0.2,
  edge: 0.05,
  confidenceScore: 0.8,
});

describe('ValuebetList', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-10-08T08:00:00.000Z'));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('resets invalid league and date filters before rendering updated items', () => {
    const firstRows = [makeRow('1', 'Serie A', '2026-10-08T12:00:00.000Z')];
    const view = render(<ValuebetList items={firstRows} onLoadMore={jest.fn()} />);

    fireEvent.press(view.getByTestId('select-first-league'));
    fireEvent.press(view.getByTestId('select-first-date'));
    expect(view.getByTestId('selected-league').props.children).toBe('Serie A');
    expect(view.getByTestId('selected-time-range').props.children).not.toBe('all');

    view.rerender(
      <ValuebetList
        items={[makeRow('2', 'La Liga', '2026-10-09T12:00:00.000Z')]}
        onLoadMore={jest.fn()}
      />,
    );

    expect(view.getByTestId('selected-league').props.children).toBe('all');
    expect(view.getByTestId('selected-time-range').props.children).toBe('all');
  });
});
