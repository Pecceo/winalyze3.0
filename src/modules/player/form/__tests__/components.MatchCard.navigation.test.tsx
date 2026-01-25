import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { MatchCard } from '@/modules/player/form/components/MatchCard';
import type { TPlayerFormMatch } from '@/modules/player/form/services/schemas';

describe('MatchCard press', () => {
  it('calls onPress handler', () => {
    const item: TPlayerFormMatch = {
      id: 123,
      date: '2025-01-01T12:00:00.000Z',
      status: 'FT',
      round: '1',
      league_id: 1,
      season_id: 2025,
      home_team_id: 10,
      away_team_id: 20,
      score_home: 1,
      score_away: 0,
      home_team: { id: 10, name: 'Home', logo: null },
      away_team: { id: 20, name: 'Away', logo: null },
      rating: 7.1,
      minutes_played: 78,
      appearance: { status: 'starter' },
    };
    const onPress = jest.fn();
    const { getByText } = render(<MatchCard item={item} teamId={10} onPress={onPress} />);
    fireEvent.press(getByText('Away'));
    expect(onPress).toHaveBeenCalled();
  });
});
