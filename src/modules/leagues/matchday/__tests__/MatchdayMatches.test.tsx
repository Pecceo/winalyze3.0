// File: src/modules/leagues/matchday/__tests__/MatchdayMatches.test.tsx
// Smoke UI test for MatchdayMatches component.

import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { MatchdayMatches } from '../index';
import { formatMatchdayHeader } from '../utils/format';

const baseMatch = {
  id: '1',
  date: new Date().toISOString(),
  status: 'NS',
  home_team: { id: 'h1', name: 'Home', logo: null },
  away_team: { id: 'a1', name: 'Away', logo: null },
} as const;

describe('MatchdayMatches', () => {
  it('renders empty without crashing', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[]} />
      </ThemeProvider>,
    );
    expect(toJSON()).toBeTruthy();
  });

  it('renders one match item (after expanding day group)', () => {
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <MatchdayMatches matches={[{ ...baseMatch }]} />
      </ThemeProvider>,
    );
    const dayLabel = formatMatchdayHeader(baseMatch.date);
    fireEvent.press(getByText(dayLabel));
    expect(getByText('Home')).toBeTruthy();
    expect(getByText('Away')).toBeTruthy();
  });
});
