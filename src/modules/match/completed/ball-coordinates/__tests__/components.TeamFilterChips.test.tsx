import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { TeamFilterChips } from '../components/TeamFilterChips';
import { bc } from '../i18n/register';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

jest.mock('expo-image', () => {
  const { createElement } = jest.requireActual('react');
  const MockImage = (props: Record<string, unknown>) => createElement('mock-image', props);
  return { Image: MockImage };
});

describe('TeamFilterChips', () => {
  it('attiva il filtro corretto e invoca onChange quando viene premuto l’altro chip', () => {
    const handleChange = jest.fn();

    const { getByLabelText } = renderWithTheme(
      <TeamFilterChips filter="home" onChange={handleChange} homeLogo={null} awayLogo={null} />,
    );

    const awayChip = getByLabelText(bc('filters.away'));
    fireEvent.press(awayChip);

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(handleChange).toHaveBeenCalledWith('away');
  });

  it('mostra i loghi se forniti', () => {
    const { toJSON } = renderWithTheme(
      <TeamFilterChips
        filter="home"
        onChange={jest.fn()}
        homeLogo="https://home/logo.png"
        awayLogo="https://away/logo.png"
      />,
    );

    const snapshot = JSON.stringify(toJSON());
    expect(snapshot).toContain('https://home/logo.png');
    expect(snapshot).toContain('https://away/logo.png');
  });
});
