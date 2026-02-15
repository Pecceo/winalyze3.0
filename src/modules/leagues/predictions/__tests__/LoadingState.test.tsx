import { render } from '@testing-library/react-native';
import React from 'react';

import { LoadingState } from '../components/LoadingState';

describe('LoadingState', () => {
  test('renders default message and progress accessibility', () => {
    const { getByLabelText, getByText } = render(<LoadingState />);
    expect(getByLabelText('Caricamento partite in corso...')).toBeTruthy();
    expect(getByText('Caricamento partite in corso...')).toBeTruthy();
  });

  test('renders custom message', () => {
    const { getByText } = render(<LoadingState message="Loading custom" />);
    expect(getByText('Loading custom')).toBeTruthy();
  });
});
