import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { FormationField } from '../components/FormationField';

describe('FormationField snapshot', () => {
  test('renders stable layout', () => {
    const { toJSON } = render(
      <ThemeProvider theme={baseTheme}>
        <FormationField />
      </ThemeProvider>,
    );
    expect(toJSON()).toMatchSnapshot();
  });
});
