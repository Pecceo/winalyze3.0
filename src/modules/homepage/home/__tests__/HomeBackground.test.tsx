import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { HomeBackground } from '../components/HomeBackground';

describe('HomeBackground', () => {
  it('renders without crashing', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <HomeBackground />
      </ThemeProvider>,
    );

    expect(toJSON()).toBeTruthy();
  });
});
