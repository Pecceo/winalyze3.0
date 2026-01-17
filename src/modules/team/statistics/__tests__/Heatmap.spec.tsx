import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { Heatmap } from '../components/Heatmap';

jest.mock('d3-contour', () => ({
  contours: () => {
    const api = (_: unknown) => [];
    return Object.assign(api, {
      size: () => api,
      thresholds: () => api,
    });
  },
}));

jest.mock('@/core/analytics', () => ({ track: jest.fn() }));

describe('Heatmap', () => {
  it('renders with sample points', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <Heatmap
          width={350}
          height={300}
          points={[
            { x: 40, y: 60, density: 1 },
            { x: 120, y: 80, density: 0.6 },
          ]}
          maxDensity={1}
        />
      </ThemeProvider>,
    );

    expect(toJSON()).toBeTruthy();
  });
});
