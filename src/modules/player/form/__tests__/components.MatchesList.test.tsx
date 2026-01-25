import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { MatchesList } from '@/modules/player/form/components/MatchesList';
import type { TPlayerFormMatch } from '@/modules/player/form/services/schemas';

const items: TPlayerFormMatch[] = [
  {
    id: 1,
    date: '2025-01-01T12:00:00.000Z',
    status: 'FT',
    round: '1',
    league_id: 1,
    season_id: 2025,
    home_team_id: 10,
    away_team_id: 20,
    score_home: 2,
    score_away: 1,
    home_team: { id: 10, name: 'Home', logo: null },
    away_team: { id: 20, name: 'Away', logo: null },
    rating: 7.1,
    minutes_played: 90,
    appearance: { status: 'starter' },
  },
  {
    id: 2,
    date: '2025-01-02T12:00:00.000Z',
    status: 'FT',
    round: '2',
    league_id: 1,
    season_id: 2025,
    home_team_id: 30,
    away_team_id: 10,
    score_home: 0,
    score_away: 0,
    home_team: { id: 30, name: 'Home2', logo: null },
    away_team: { id: 10, name: 'Away2', logo: null },
    rating: 6.2,
    minutes_played: 25,
    appearance: { status: 'substitute' },
  },
];

describe('MatchesList', () => {
  it('renders items and triggers onMatchPress', () => {
    const onMatchPress = jest.fn();
    const { getByText } = render(
      <MatchesList matches={items} teamId={10} onMatchPress={onMatchPress} />,
    );
    fireEvent.press(getByText('Away'));
    expect(onMatchPress).toHaveBeenCalledWith(items[0]);
  });
});
