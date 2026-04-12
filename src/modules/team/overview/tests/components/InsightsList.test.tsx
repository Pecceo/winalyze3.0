import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';
import { InsightsList } from '@/modules/team/overview/components/InsightsList';
import type { InsightItem } from '@/modules/team/overview/types';

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('InsightsList', () => {
  it('renders items and prioritizes increases', () => {
    const items: InsightItem[] = [
      {
        message: 'Ha commesso meno falli',
        type: 'decrease',
        polarity: 'positive',
        period: 'last10',
        context: 'generale',
      },
      {
        message: 'Ha subito piu tiri',
        type: 'increase',
        polarity: 'negative',
        period: 'last5',
        context: 'generale',
      },
    ];

    const { getByText, getAllByText } = renderWithTheme(<InsightsList items={items} />);

    expect(getByText('Insight statistici')).toBeTruthy();
    const messages = getAllByText(/Ha /i);
    expect(messages[0].props.children).toBe('Ha subito piu tiri');
    expect(messages[1].props.children).toBe('Ha commesso meno falli');
  });
});
