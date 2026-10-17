import { render } from '@testing-library/react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { TopAngles } from '../components/TopAngles';
import type { Angle } from '../utils/propsModel';

const angles: Angle[] = [
  {
    id: 'a1',
    kind: 'card',
    playerId: 'p1',
    playerName: 'H. Heggheim',
    side: 'home',
    probability: 0.6,
    reasons: [],
  },
];

describe('TopAngles', () => {
  test('righe trasparenti e titolo su più righe (non troncato)', () => {
    const { getByTestId, getByText } = render(<TopAngles angles={angles} statsReady />);

    const flat = StyleSheet.flatten(getByTestId('combined-angle-a1').props.style);
    expect(flat.backgroundColor).toBe('rgba(0,0,0,0)');

    const title = getByText('H. Heggheim — candidato al giallo');
    expect(title.props.numberOfLines).toBeUndefined();
  });
});
