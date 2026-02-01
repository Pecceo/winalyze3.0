import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { MatchCard } from '../components/MatchCard';
import type { MatchData } from '../types';

const match: MatchData = {
  id: 1,
  date: '2024-01-01T00:00:00Z',
  home_team_id: 10,
  away_team_id: 20,
  home_team: { name: 'Home', logo: '' },
  away_team: { name: 'Away', logo: '' },
  match_statistics: { shots_home: 8, shots_away: 5 },
};

const getValue = () => '8 - 5';
const getBorderColor = () => '#10b981';
const getNumericValue = () => 8;

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

test('MatchCard renders accessibility label and row', () => {
  const { getByLabelText, getByTestId } = renderWithTheme(
    <MatchCard
      match={match}
      teamId={10}
      getValue={getValue}
      getNumericValue={getNumericValue}
      getBorderColor={getBorderColor}
      maxValue={10}
    />,
  );
  expect(getByTestId('match-card-1')).toBeTruthy();
  expect(getByLabelText(/Away/)).toBeTruthy();
  expect(getByLabelText(/8 - 5/)).toBeTruthy();
});
