import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import type { TPlayerFormMatch } from '@/modules/player/form/services/schemas';

import { FormHeader } from '../components/FormHeader';

const baseMatch: TPlayerFormMatch = {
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

describe('FormHeader filters', () => {
  it('uses the shared horizontal chip pattern and preserves filter callbacks', () => {
    const onLimitChange = jest.fn();
    const onFilterChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <FormHeader
          matches={[]}
          teamId="1"
          limitCount={10}
          appearanceFilter="all"
          refreshing={false}
          onLimitChange={onLimitChange}
          onFilterChange={onFilterChange}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('player.form.limits.scroll')).toBeTruthy();
    expect(getByTestId('player.form.filters.scroll')).toBeTruthy();
    expect(getByTestId('player.form.limit.10').props.accessibilityState).toEqual({
      selected: true,
      disabled: false,
    });
    fireEvent.press(getByTestId('player.form.limit.all'));
    fireEvent.press(getByTestId('player.form.filter.starter'));
    expect(onLimitChange).toHaveBeenCalledWith('all');
    expect(onFilterChange).toHaveBeenCalledWith('starter');
  });

  it('keeps the existing refresh lock on the limit controls', () => {
    const onLimitChange = jest.fn();
    const { getByTestId } = render(
      <ThemeProvider theme={baseTheme}>
        <FormHeader
          matches={[]}
          teamId="1"
          limitCount={10}
          appearanceFilter="all"
          refreshing
          onLimitChange={onLimitChange}
          onFilterChange={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(getByTestId('player.form.limit.10').props.accessibilityState).toEqual({
      selected: true,
      disabled: true,
    });
    fireEvent.press(getByTestId('player.form.limit.all'));
    expect(onLimitChange).not.toHaveBeenCalled();
  });

  it('keeps substitute and absent counters while using the clarified Italian labels', () => {
    const matches: TPlayerFormMatch[] = [
      baseMatch,
      { ...baseMatch, id: 2, appearance: { status: 'substitute' } },
      { ...baseMatch, id: 3, appearance: { status: 'bench' } },
      { ...baseMatch, id: 4, appearance: { status: 'sidelined' } },
    ];
    const { getByText } = render(
      <ThemeProvider theme={baseTheme}>
        <FormHeader
          matches={matches}
          teamId="1"
          limitCount={10}
          appearanceFilter="all"
          refreshing={false}
          onLimitChange={jest.fn()}
          onFilterChange={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(getByText('Subentrato 1')).toBeTruthy();
    expect(getByText('Fuori 2')).toBeTruthy();
  });
});
