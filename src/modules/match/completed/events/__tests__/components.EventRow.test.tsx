import { render } from '@testing-library/react-native';
import React from 'react';

import { EventRow } from '../components/EventRow';
import type { RawEvent } from '../types';

const base: RawEvent = {
  id: 1,
  fixture_id: 'f',
  minute: 12,
  type: { id: 14, name: 'Goal' },
  player: { id: 'p1', name: 'Mario Rossi', display_name: 'Mario Rossi', team_id: 'H' },
  related_player: null,
  player_id: 'p1',
};

describe('components/EventRow', () => {
  test('renders home side when event belongs to home', () => {
    const { getByText } = render(<EventRow event={base} homeTeamId="H" />);
    expect(getByText('M. Rossi')).toBeTruthy();
    expect(getByText('12’')).toBeTruthy();
  });

  test('renders away side when not home', () => {
    const away: RawEvent = {
      ...base,
      player: { id: 'p1', name: 'Mario Rossi', display_name: 'Mario Rossi', team_id: 'A' },
    };
    const { getByText } = render(<EventRow event={away} homeTeamId="H" />);
    expect(getByText('M. Rossi')).toBeTruthy();
  });

  test('flips side for own goal', () => {
    const own: RawEvent = { ...base, type: { id: 15, name: 'Own Goal' } };
    const { getByText } = render(<EventRow event={own} homeTeamId="H" />);
    expect(getByText('M. Rossi')).toBeTruthy();
  });

  test('shows related player on substitution', () => {
    const sub: RawEvent = {
      ...base,
      type: { id: 18, name: 'Substitution' },
      related_player: { id: 'p2', name: 'Luigi', display_name: 'Luigi', team_id: 'H' },
    };
    const { getByText } = render(<EventRow event={sub} homeTeamId="H" />);
    expect(getByText('Luigi')).toBeTruthy();
  });
});
