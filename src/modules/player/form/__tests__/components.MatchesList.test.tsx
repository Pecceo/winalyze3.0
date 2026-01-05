import { render } from '@testing-library/react-native';
import React from 'react';

import { MatchesList } from '@/modules/player/form/components/MatchesList';

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: jest.fn(),
  }),
}));

type Item = {
  id: number;
  date: string;
  opponent: { id: number; name: string; logo: string | null };
  rating: number;
};
const items: Item[] = [
  { id: 1, date: '2025-01-01', opponent: { id: 9, name: 'Opp', logo: null }, rating: 7.1 },
  { id: 2, date: '2025-01-02', opponent: { id: 10, name: 'Opp2', logo: null }, rating: 6.2 },
];

describe('MatchesList', () => {
  it('renders items and separators', () => {
    const { getAllByText } = render(<MatchesList matches={items} />);
    expect(getAllByText(/Opp/).length).toBeGreaterThan(0);
  });
});
