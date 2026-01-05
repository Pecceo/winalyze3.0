// File: src/modules/leagues/matchday/__tests__/MatchdayMatches.test.tsx
// Smoke UI test for MatchdayMatches component.

import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { MatchdayMatches } from '../index';

const baseMatch = {
  id: '1',
  date: new Date().toISOString(),
  status: 'NS',
  home_team: { id: 'h1', name: 'Home', logo: null },
  away_team: { id: 'a1', name: 'Away', logo: null },
} as const;

describe('MatchdayMatches', () => {
  it('renders empty without crashing', () => {
    const { toJSON } = render(<MatchdayMatches matches={[]} />);
    expect(toJSON()).toBeTruthy();
  });

  it('renders one match item (after expanding day group)', () => {
    const { getByText } = render(<MatchdayMatches matches={[{ ...baseMatch }]} />);
    const dayLabel = new Date(baseMatch.date).toLocaleDateString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      weekday: 'long',
    });
    fireEvent.press(getByText(dayLabel));
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
  });

});
