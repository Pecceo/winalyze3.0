import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { StandingsRow } from '../components/StandingsRow';
import { getStandingsLayout } from '../constants/layout';
import type { ViewMode } from '../hooks/useStandings';
import type { Standing } from '../services/schemas';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ bottom: 0, left: 0, right: 0, top: 0 }),
}));

describe('StandingsRow', () => {
  const baseItem: Standing = {
    team_id: 't1',
    league_id: 'l1',
    team: { id: 't1', name: 'Team 1', logo: null },
    position: 1,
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
    const onRulePress = jest.fn();
    const result = render(
      <ThemeProvider theme={baseTheme}>
        <StandingsRow
          item={item}
          index={0}
          viewMode={viewMode}
          onPress={onPress}
          onRulePress={onRulePress}
        />
      </ThemeProvider>,
    );
    return { ...result, onPress, onRulePress };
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

  it('renders a colored clickable rank badge and emits the translated rule label', () => {
    const { getByTestId, onPress, onRulePress } = renderRow('compact', {
      standing_rule_type_id: 180,
    });
    const badgeStyle = StyleSheet.flatten(getByTestId('standings.rankBadge.1').props.style);

    expect(badgeStyle.backgroundColor).toBe('#003366');

    fireEvent.press(getByTestId('standings.rankBadge.1'));

    expect(onRulePress).toHaveBeenCalledWith({
      color: '#003366',
      label: 'UEFA Champions League',
      textColor: baseTheme.colors.white,
    });
    expect(onPress).not.toHaveBeenCalled();
  });

  it('uses the official position instead of the rendered index', () => {
    const { getByTestId, queryByTestId } = renderRow('compact', { position: 7 });

    expect(getByTestId('standings.rankBadge.7')).toBeTruthy();
    expect(queryByTestId('standings.rankBadge.1')).toBeNull();
  });
});
