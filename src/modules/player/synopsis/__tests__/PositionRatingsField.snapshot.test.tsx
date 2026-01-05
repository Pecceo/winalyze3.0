/* eslint-disable import/order, import/newline-after-import */
import { render } from '@testing-library/react-native';

import React from 'react';
import { PositionRatingsField } from '../components/PositionRatingsField';
import Animated from 'react-native-reanimated';

jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

describe('PositionRatingsField structure', () => {
  it('renders average label and multiple badges', () => {
    const { getByText, UNSAFE_getAllByType } = render(
      <PositionRatingsField
        positions={{
          GK: { avg: 6.2, count: 10 },
          DEF: { avg: 6.8, count: 12 },
          MID: { avg: 6.7, count: 11 },
          FWD: { avg: 6.9, count: 9 },
        }}
      />,
    );
    getByText('Valutazione media (partite)');
  // Conta i contenitori per righe (Animated.View) e badge (View)
  const rows = UNSAFE_getAllByType(Animated.View);
  expect(rows.length).toBeGreaterThanOrEqual(3);
  });

  it('renders gracefully with empty positions', () => {
    const { getByText } = render(
      <PositionRatingsField positions={{}} />,
    );
    getByText('Valutazione media (partite)');
  });
});
