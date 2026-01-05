import { render } from '@testing-library/react-native';
import React from 'react';

import { HalfHeader } from '../components/HalfHeader';

describe('components/HalfHeader', () => {
  test('renders label', () => {
    const { getByText } = render(<HalfHeader label="Primo tempo" />);
    expect(getByText('Primo tempo')).toBeTruthy();
  });
});
