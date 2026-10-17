import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { MarketFamilyPickerModal } from '../MarketFamilyPickerModal';

jest.mock('@/core/i18n', () => ({
  t: (_key: string, fallback?: string) => fallback ?? _key,
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('MarketFamilyPickerModal', () => {
  it('uses the compact Match presentation without explanatory copy while retaining badges', () => {
    const { getByLabelText, getByText, queryByText } = renderWithTheme(
      <MarketFamilyPickerModal visible onSelect={jest.fn()} presentation="compact" />,
    );

    expect(
      queryByText('La scelta si applica alle tab Compare e Analysis per questa sessione.'),
    ).toBeNull();
    expect(queryByText('1X2, Doppia Chance, DNB, BTTS, U/O, Combo')).toBeNull();
    expect(queryByText('Falli, tiri, fuorigioco, corner, possesso e altre metriche')).toBeNull();
    expect(getByText('1X2')).toBeTruthy();
    expect(getByText('Falli')).toBeTruthy();
    expect(getByLabelText('Mercati classici').props.accessibilityState).toEqual({
      selected: false,
    });
    expect(getByLabelText('Mercati statistici').props.accessibilityState).toEqual({
      selected: false,
    });
  });

  it('preserves market selection callbacks in the compact presentation', () => {
    const onSelect = jest.fn();
    const { getByTestId } = renderWithTheme(
      <MarketFamilyPickerModal visible onSelect={onSelect} presentation="compact" />,
    );

    fireEvent.press(getByTestId('market-picker-option-classic'));
    fireEvent.press(getByTestId('market-picker-option-statistics'));

    expect(onSelect).toHaveBeenNthCalledWith(1, 'classic');
    expect(onSelect).toHaveBeenNthCalledWith(2, 'statistics');
  });

  it('keeps the detailed presentation for shared consumers outside Match Upcoming', () => {
    const { getByText } = renderWithTheme(<MarketFamilyPickerModal visible onSelect={jest.fn()} />);

    expect(
      getByText('La scelta si applica alle tab Compare e Analysis per questa sessione.'),
    ).toBeTruthy();
    expect(getByText('1X2, Doppia Chance, DNB, BTTS, U/O, Combo')).toBeTruthy();
  });
});
