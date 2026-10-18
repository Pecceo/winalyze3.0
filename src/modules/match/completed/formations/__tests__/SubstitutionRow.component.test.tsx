import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SubstitutionRow } from '../components/SubstitutionRow';

jest.mock('@/core/i18n', () => ({
  t: (_k: string, d?: string) => d ?? _k,
}));

jest.mock('@/shared/components/EventIcon', () => {
  const ReactLocal = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  return {
    EventIcon: ({ typeId }: { typeId: number }) =>
      ReactLocal.createElement(Text, null, `icon-${typeId}`),
  };
});

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('SubstitutionRow', () => {
  it('renders incoming and outgoing players with event icons and overflow', () => {
    const { getByText, queryByText } = renderWithTheme(
      <SubstitutionRow
        minute={60}
        playerIn={{ display_name: 'In Player' }}
        playerOut={{ display_name: 'Out Player' }}
        ratingIn={7.25}
        iconsIn={[
          { key: 'goal-1-primary', typeId: 14, minute: 10 },
          { key: 'card-2-primary', typeId: 19, minute: 20 },
          { key: 'assist-3-primary', typeId: 9001, minute: 30 },
        ]}
      />,
    );

    expect(getByText("60'")).toBeTruthy();
    expect(getByText('In Player')).toBeTruthy();
    expect(getByText('Out Player')).toBeTruthy();
    expect(getByText('7.3')).toBeTruthy();
    expect(getByText('7.3').props.accessibilityLabel).toContain('7.3');

    expect(getByText('icon-14')).toBeTruthy();
    expect(getByText('icon-19')).toBeTruthy();
    expect(queryByText('icon-9001')).toBeNull();
    expect(getByText('+1')).toBeTruthy();
  });

  it('falls back to unknown label when names are missing', () => {
    const { getAllByText } = renderWithTheme(<SubstitutionRow minute={75} />);

    expect(getAllByText('common.unknown').length).toBeGreaterThan(0);
  });

  it('does not render a placeholder rating as a valid rating', () => {
    const { getByTestId } = renderWithTheme(
      <SubstitutionRow
        minute={75}
        playerIn={{ display_name: 'Incoming' }}
        playerOut={{ display_name: 'Outgoing' }}
        ratingIn={0}
      />,
    );

    expect(getByTestId('match-formations-substitution-rating').props.children).toBe('—');
  });
});
