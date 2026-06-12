import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { StandingsRow } from '../components/StandingsRow';
import { getStandingsLayout } from '../constants/layout';
import type { ViewMode } from '../hooks/useStandings';
import type { Standing } from '../services/schemas';

describe('StandingsRow', () => {
  const baseItem: Standing = {
    team_id: 't1',
    league_id: 'l1',
    team: { id: 't1', name: 'Team 1', logo: null },
    points: 12,
    played: 5,
    won: 4,
    draw: 0,
    lost: 1,
    goals_for: 10,
    goals_against: 5,
    goalDifference: 5,
    form: 'WDL',
  };

  function renderRow(viewMode: ViewMode, overrides: Partial<Standing> = {}) {
    const item = { ...baseItem, ...overrides };
    const onPress = jest.fn();
    const result = render(
      <ThemeProvider theme={baseTheme}>
        <StandingsRow item={item} index={0} viewMode={viewMode} onPress={onPress} />
      </ThemeProvider>,
    );
    return { ...result, onPress };
  }

  it('renders compact view without form dots and triggers press', () => {
    const { queryByLabelText, getByTestId, onPress } = renderRow('compact', {
      form: null,
      team: { id: 't1', name: 'Team 1', logo: null },
    });

    fireEvent.press(getByTestId('row-0'));
    expect(onPress).toHaveBeenCalledWith('t1');

    // In compact mode il blocco forma non viene renderizzato
    expect(queryByLabelText(/Forma:/i)).toBeNull();
  });

  it('renders full view with dots based on form', () => {
    const { getByLabelText } = renderRow('full', { form: 'WDL' });

    const formLabel = getByLabelText(/Forma: ultimi 3 risultati/i);
    expect(formLabel).toBeTruthy();
  });

  it('keeps long team names inside the team column after the logo', () => {
    const longName = 'Paris Saint Germain';
    const { getByText } = renderRow('compact', {
      team: { id: 't1', name: longName, logo: 'logo.png' },
    });
    const layout = getStandingsLayout(baseTheme);
    const nameStyle = StyleSheet.flatten(getByText(longName).props.style);

    expect(nameStyle.width).toBe(layout.col.team - layout.logo.size - baseTheme.spacing.xs);
    expect(nameStyle.width).toBeLessThan(layout.col.team);
  });
});
