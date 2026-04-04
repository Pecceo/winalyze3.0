import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { CategorySection } from '../components/CategorySection';

const items = [
  {
    id: '1',
    value: 5,
    name: 'A',
    display_name: 'A',
    country_id: null,
    photo: 'x',
    team_name: 'T',
    team_logo: 't',
  },
  {
    id: '2',
    value: 4,
    name: 'B',
    display_name: 'B',
    country_id: null,
    photo: 'x',
    team_name: 'T',
    team_logo: 't',
  },
  {
    id: '3',
    value: 3,
    name: 'C',
    display_name: 'C',
    country_id: null,
    photo: 'x',
    team_name: 'T',
    team_logo: 't',
  },
];

describe('CategorySection', () => {
  it('renders title and rows, then calls onMore', () => {
    const onMore = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Gol"
          items={items}
          format={(v) => String(v)}
          onMore={onMore}
          onLess={jest.fn()}
          onNavigatePlayer={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Gol')).toBeTruthy();
    fireEvent.press(screen.getByText('Mostra Altro'));
    expect(onMore).toHaveBeenCalled();
  });

  it('invokes onNavigatePlayer on player press', () => {
    const onNavigatePlayer = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Gol"
          items={items}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={onNavigatePlayer}
        />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByText('A'));
    expect(onNavigatePlayer).toHaveBeenCalledWith('1');
  });

  it('renders the minimum matches explanation for empty categories', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Minuti"
          items={[]}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={jest.fn()}
          emptyTitle="Statistiche in arrivo"
          emptySubtitle="Servono almeno 5 presenze con la squadra."
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Statistiche in arrivo')).toBeTruthy();
    expect(screen.getByText('Servono almeno 5 presenze con la squadra.')).toBeTruthy();
  });

  it('renders a retry state for failed categories', () => {
    const onRetry = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Assist"
          items={[]}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={jest.fn()}
          failed
          onRetry={onRetry}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Impossibile caricare questa categoria al momento')).toBeTruthy();
    fireEvent.press(screen.getByText('Riprova'));
    expect(onRetry).toHaveBeenCalled();
  });

  it('does not emit duplicate key warnings with duplicate player ids', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    const duplicateItems = [
      { ...items[0], id: '129968', team_name: 'Milan', value: 90 },
      { ...items[0], id: '129968', team_name: 'Milan', value: 90 },
    ];

    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Minuti"
          items={duplicateItems}
          expanded
          expandedItems={duplicateItems}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={jest.fn()}
        />
      </ThemeProvider>,
    );

    const hasDuplicateKeyWarning = consoleError.mock.calls.some((call) =>
      call.some((value) => String(value).includes('same key')),
    );
    expect(hasDuplicateKeyWarning).toBe(false);
    consoleError.mockRestore();
  });
});
