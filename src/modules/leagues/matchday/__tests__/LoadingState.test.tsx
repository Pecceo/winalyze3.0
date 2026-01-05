// File: src/modules/leagues/matchday/__tests__/LoadingState.test.tsx
/* eslint-disable import/order */
import { render } from '@testing-library/react-native';

import React from 'react';
import { LoadingState } from '../components/LoadingState';

describe('LoadingState (matchday)', () => {
  it('renders spinner and default message', () => {
    const { getByText } = render(<LoadingState />);
    expect(getByText(/Caricamento|loading/i)).toBeTruthy();
  });
});
