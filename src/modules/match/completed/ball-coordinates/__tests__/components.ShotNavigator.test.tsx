import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { ShotNavigator } from '../components/ShotNavigator';
import { bc } from '../i18n/register';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('ShotNavigator', () => {
  it('mostra etichetta corretta con indice corrente e totale', () => {
    const { getByText } = renderWithTheme(
      <ShotNavigator index={0} total={5} onPrev={jest.fn()} onNext={jest.fn()} />,
    );

    const expected = bc('navigator.label', 'Tiro {x} di {y}')
      .replace('{x}', '1')
      .replace('{y}', '5');

    expect(getByText(expected)).toBeTruthy();
  });

  it('invoca onPrev e onNext quando si premono i pulsanti', () => {
    const onPrev = jest.fn();
    const onNext = jest.fn();

    const { getByLabelText } = renderWithTheme(
      <ShotNavigator index={1} total={3} onPrev={onPrev} onNext={onNext} />,
    );

    fireEvent.press(getByLabelText(bc('navigator.prev')));
    fireEvent.press(getByLabelText(bc('navigator.next')));

    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
