import { ThemeProvider } from '@shopify/restyle';
import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { FormationSkeleton } from '../components/LoadingState';

describe('FormationSkeleton', () => {
  test('renderizza placeholder cerchi', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <FormationSkeleton />
      </ThemeProvider>,
    );
    // Heuristica: cercare accessibilityLabel
    const root = screen.getByLabelText(/Scheletro formazione/i);
    expect(root).toBeTruthy();
  });
});
