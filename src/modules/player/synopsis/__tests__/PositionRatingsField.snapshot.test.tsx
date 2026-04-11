import { render } from '@testing-library/react-native';
import React from 'react';
import Animated from 'react-native-reanimated';

import { PositionRatingsField } from '../components/PositionRatingsField';

jest.mock('../i18n/register', () => ({ psy: (k: string, d?: string) => d ?? k }));

describe('PositionRatingsField structure', () => {
  it('renders average label and multiple badges', () => {
    const { getByText, UNSAFE_getAllByType } = render(
      <PositionRatingsField
        positions={{
          '1:1:1': { avg: 6.2, count: 10, row: 1, col: 1, colCount: 1 },
          '3:2:4': { avg: 6.8, count: 12, row: 3, col: 2, colCount: 4 },
          '4:3:3': { avg: 6.7, count: 11, row: 4, col: 3, colCount: 3 },
          '5:2:2': { avg: 6.9, count: 9, row: 5, col: 2, colCount: 2 },
        }}
      />,
    );
    getByText('ATTACCO');
    getByText('DIFESA');
    getByText(/posizioni giocate/i);
    // Verifica che restino almeno i wrapper animati del campo
    const rows = UNSAFE_getAllByType(Animated.View);
    expect(rows.length).toBeGreaterThanOrEqual(2);
  });

  it('renders gracefully with empty positions', () => {
    const { getByText } = render(<PositionRatingsField positions={{}} />);
    getByText(/posizioni giocate/i);
  });
});
