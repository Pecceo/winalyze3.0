import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchCard } from '@/modules/player/form/components/MatchCard';
import type { TMatchItem } from '@/modules/player/form/services/schemas';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

const baseItem: TMatchItem = {
  id: 1,
  date: '2025-01-01',
  opponent: { id: 9, name: 'Opp', logo: null },
  rating: 7.5,
  isHomeTeam: true,
  sidelined: null,
};

describe('MatchCard', () => {
  it('renders opponent name and rating', () => {
    const { getByText } = render(<MatchCard item={baseItem} />);
    expect(getByText('Opp')).toBeTruthy();
    expect(getByText('7.5')).toBeTruthy();
  });

  it('shows perfect star for rating 10.0', () => {
    const item = { ...baseItem, rating: 10.0 } as TMatchItem;
    const { getByText } = render(<MatchCard item={item} />);
    expect(getByText('★')).toBeTruthy();
  });

  it('renders sidelined badge when present', () => {
    const item = {
      ...baseItem,
      sidelined: { typeId: 1, reason: 'Infortunio', category: 'Injury', isRedCard: false },
    } as TMatchItem;
    const { getByText } = render(<MatchCard item={item} />);
    expect(getByText('Infortunio')).toBeTruthy();
  });
});
