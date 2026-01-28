import { render } from '@testing-library/react-native';
import React from 'react';

import { LoadingState } from '../components/LoadingState';

describe('components/LoadingState', () => {
  test('renders loading label', () => {
    const { getByText } = render(<LoadingState />);
    expect(getByText('Caricamento eventi...')).toBeTruthy();
  });
});
