import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { SubstitutionsList } from '../components/SubstitutionsList';
import type { SubstitutionItem } from '../hooks/useMatchSubstitutions';

jest.mock('../i18n/register', () => ({
  mf: (_k: string, d?: string) => d ?? _k,
}));

const renderWithTheme = (ui: React.ReactElement) =>
  render(<ThemeProvider theme={baseTheme}>{ui}</ThemeProvider>);

describe('SubstitutionsList', () => {
  it('renders empty state when no items are available', () => {
    const { getByText } = renderWithTheme(<SubstitutionsList items={[]} coachName={null} />);

    expect(getByText('Allenatore')).toBeTruthy();
    expect(getByText('Sconosciuto')).toBeTruthy();
    expect(getByText('Nessuna sostituzione disponibile')).toBeTruthy();
  });

  it('renders coach row and substitutions', () => {
    const items: SubstitutionItem[] = [
      {
        id: 1,
        minute: 60,
        player: { display_name: 'Player In' },
        related_player: { display_name: 'Player Out' },
      },
    ];

    const { getByText } = renderWithTheme(
      <SubstitutionsList items={items} coachName="Mister Rossi" />,
    );

    expect(getByText('Mister Rossi')).toBeTruthy();
    expect(getByText('Player In')).toBeTruthy();
    expect(getByText('Player Out')).toBeTruthy();
  });
});
