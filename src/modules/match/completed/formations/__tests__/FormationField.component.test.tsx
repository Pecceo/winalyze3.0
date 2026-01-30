import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { FormationField } from '../components/FormationField';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('FormationField', () => {
  it('renders children content', () => {
    const { getByText } = renderWithTheme(
      <FormationField>
        <Text>Inner Content</Text>
      </FormationField>,
    );

    expect(getByText('Inner Content')).toBeTruthy();
  });
});
