import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchCard } from '@/modules/player/form/components/MatchCard';
import type { TPlayerFormMatch } from '@/modules/player/form/services/schemas';

const baseItem: TPlayerFormMatch = {
  id: 1,
  date: '2025-01-01T15:00:00.000Z',
  status: 'FT',
  round: '12',
  league_id: 1,
  season_id: 2025,
  home_team_id: 10,
  away_team_id: 20,
  score_home: 2,
  score_away: 1,
  home_team: { id: 10, name: 'Home', logo: null },
  away_team: { id: 20, name: 'Away', logo: null },
  rating: 7.5,
  minutes_played: 90,
  appearance: { status: 'starter' },
};

describe('MatchCard', () => {
  it('renders opponent name and rating', () => {
    const { getByText } = render(<MatchCard item={baseItem} teamId={10} />);
    expect(getByText('Away')).toBeTruthy();
    expect(getByText('7.5')).toBeTruthy();
  });

  it('renders appearance badge when present', () => {
    const item: TPlayerFormMatch = {
      ...baseItem,
      appearance: { status: 'sidelined', label: 'Infortunio', isRedCard: false },
    };
    const { getByText } = render(<MatchCard item={item} teamId={10} />);
    expect(getByText('Infortunio')).toBeTruthy();
  });

  it('renders bench label and low rating', () => {
    const item: TPlayerFormMatch = {
      ...baseItem,
      rating: 5.0,
      appearance: { status: 'bench' },
    };
    const { getByText } = render(<MatchCard item={item} teamId={10} />);
    expect(getByText('Non utilizzato')).toBeTruthy();
    expect(getByText('5.0')).toBeTruthy();
  });

  it('renders upcoming label and zero rating', () => {
    const item: TPlayerFormMatch = {
      ...baseItem,
      rating: 0,
      appearance: { status: 'upcoming' },
    };
    const { getByText } = render(<MatchCard item={item} teamId={10} />);
    expect(getByText('Da giocare')).toBeTruthy();
    expect(getByText('0.0')).toBeTruthy();
  });
});
