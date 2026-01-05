import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { MatchCard } from '@/modules/player/form/components/MatchCard';

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
}));

describe('MatchCard navigation', () => {
  it('navigates to MatchDetail on press', () => {
    const item: {
      id: number;
      date: string;
      opponent: { id: number; name: string; logo: string | null };
      rating: number;
      isHomeTeam: boolean;
    } = {
      id: 123,
      date: '2025-01-01',
      opponent: { id: 9, name: 'Opp', logo: null },
      rating: 7.1,
      isHomeTeam: true,
    };
    const { getByText } = render(<MatchCard item={item} />);
    // Press sul testo nome (dentro TouchableOpacity)
    fireEvent.press(getByText('Opp'));
    expect(mockNavigate).toHaveBeenCalledWith('MatchDetail', { matchId: 123 });
  });
});
