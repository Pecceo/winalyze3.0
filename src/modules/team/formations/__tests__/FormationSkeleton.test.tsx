import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { FormationSkeleton } from '../components/LoadingState';

describe('FormationSkeleton', () => {
  test('renderizza placeholder cerchi', () => {
    render(<FormationSkeleton />);
    // Heuristica: cercare accessibilityLabel
    const root = screen.getByLabelText(/Skeleton formazione/i);
    expect(root).toBeTruthy();
  });
});
