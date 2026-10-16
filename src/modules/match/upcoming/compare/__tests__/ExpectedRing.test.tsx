// File: src/modules/match/upcoming/compare/__tests__/ExpectedRing.test.tsx
// Descrizione: Test UI per ExpectedRing.
// Responsabilità: Verificare rendering base e gestione segmenti.

import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';

import { baseTheme } from '@/core/theme/theme';

import { ExpectedRing } from '../components/ExpectedRing';

const SvgMock = (props: React.ComponentProps<typeof View>) => <View {...props} />;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: SvgMock,
  Circle: SvgMock,
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('ExpectedRing', () => {
  it('renders value and label', () => {
    const { getByText } = renderWithTheme(
      <ExpectedRing
        value={24.3}
        maxValue={30}
        label="Attesi"
        color="#00FF88"
        trackColor="#111111"
        valueFormatter={(v) => v.toFixed(1)}
      />,
    );

    expect(getByText('24.3')).toBeTruthy();
    expect(getByText('Attesi')).toBeTruthy();
  });

  it('renders with segments without crashing', () => {
    const { getByText } = renderWithTheme(
      <ExpectedRing
        value={24.3}
        maxValue={24.3}
        label="Segmenti"
        color="#00FF88"
        trackColor="#111111"
        segments={[
          { key: 'home', value: 13.6, color: '#00FF88' },
          { key: 'away', value: 10.7, color: '#EF4444' },
        ]}
      />,
    );

    expect(getByText('Segmenti')).toBeTruthy();
  });
});
