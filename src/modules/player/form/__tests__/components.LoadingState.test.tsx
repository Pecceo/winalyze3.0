import { render } from '@testing-library/react-native';
import React from 'react';

import { LoadingState } from '@/modules/player/form/components/LoadingState';

describe('LoadingState', () => {
  it('renders spinner and message', () => {
    const { getByText } = render(<LoadingState message="Caricamento forma..." />);
    expect(getByText('Caricamento forma...')).toBeTruthy();
  });
});
