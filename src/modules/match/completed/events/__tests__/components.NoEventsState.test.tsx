import { render } from '@testing-library/react-native';
import React from 'react';

import { NoEventsState } from '../components/NoEventsState';

describe('components/NoEventsState', () => {
  test('renders title and empty message', () => {
    const { getByText } = render(<NoEventsState />);
    expect(getByText('Eventi')).toBeTruthy();
    expect(getByText('Nessun evento disponibile')).toBeTruthy();
  });
});
