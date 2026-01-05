import { render } from '@testing-library/react-native';
import React from 'react';

import { VarRow } from '../components/VarRow';
import type { RawEvent } from '../types';
import { EVENT_TYPE } from '../utils/events';

const base: RawEvent = {
  id: 'e1',
  fixture_id: 'f1',
  minute: 45,
  type: { id: EVENT_TYPE.VAR, name: 'VAR' },
  player: null,
  related_player: null,
  player_id: null,
};

describe('components/VarRow', () => {
  test('renders VAR label and minute', () => {
    const { getByText } = render(<VarRow event={base} />);
    expect(getByText('45’')).toBeTruthy();
  });

  test('returns null when not VAR', () => {
    const notVar: RawEvent = { ...base, type: { id: 14, name: 'Goal' } };
    const { toJSON } = render(<VarRow event={notVar} />);
    expect(toJSON()).toBeNull();
  });
});
