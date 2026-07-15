// File: src/modules/leagues/predictions/__tests__/ModelScoreboard.test.tsx
// Description: Test dello scoreboard 'rendimento del modello'.

import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

jest.mock('@/core/i18n', () => ({ t: (_key: string, fallback?: string) => fallback ?? _key }));

import { ModelScoreboard } from '../components/ModelScoreboard';

describe('ModelScoreboard', () => {
  const renderWithTheme = (ui: React.ReactElement) =>
    render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

  it('mostra hit-rate e le pill degli esiti', () => {
    const { getByTestId, getByText } = renderWithTheme(
      <ModelScoreboard
        score={{ win: 18, loss: 7, void: 2, decided: 25, settled: 27, hitRate: 0.72 }}
      />,
    );
    expect(getByTestId('predictions.modelScoreboard')).toBeTruthy();
    expect(getByText('72%')).toBeTruthy();
    expect(getByText('18 ✓')).toBeTruthy();
    expect(getByText('7 ✕')).toBeTruthy();
  });

  it('mostra un trattino quando non ci sono esiti decisi', () => {
    const { getByText } = renderWithTheme(
      <ModelScoreboard
        score={{ win: 0, loss: 0, void: 3, decided: 0, settled: 3, hitRate: null }}
      />,
    );
    expect(getByText('—')).toBeTruthy();
  });
});
