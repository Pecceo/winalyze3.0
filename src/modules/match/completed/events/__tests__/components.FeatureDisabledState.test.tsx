import { render } from '@testing-library/react-native';
import React from 'react';

import { FeatureDisabledState } from '../components/FeatureDisabledState';

describe('components/FeatureDisabledState', () => {
  test('renders title and subtitle', () => {
    const { getByText } = render(<FeatureDisabledState />);
    expect(getByText('Eventi')).toBeTruthy();
    expect(getByText('Funzione temporaneamente disabilitata')).toBeTruthy();
  });
});
