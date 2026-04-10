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
          mode="players"
          items={items}
          format={(v) => String(v)}
          onMore={onMore}
          onLess={jest.fn()}
          onNavigateItem={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Gol')).toBeTruthy();
    fireEvent.press(screen.getByText('Mostra Altro'));
    expect(onMore).toHaveBeenCalled();
  });

  it('invokes onNavigatePlayer on player press', () => {
    const onNavigateItem = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Gol"
          mode="players"
          items={items}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigateItem={onNavigateItem}
        />
      </ThemeProvider>,
    );

    fireEvent.press(screen.getByText('A'));
    expect(onNavigateItem).toHaveBeenCalledWith('1');
  });

  it('renders the minimum matches explanation for empty categories', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Minuti"
          mode="players"
          items={[]}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigateItem={jest.fn()}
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
          mode="players"
          items={[]}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigateItem={jest.fn()}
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
    const duplicateItems: typeof items = [
      {
        id: '129968',
        value: 90,
        name: 'A',
        display_name: 'A',
        country_id: null,
        photo: 'x',
        team_name: 'Milan',
        team_logo: 't',
      },
      {
        id: '129968',
        value: 90,
        name: 'A',
        display_name: 'A',
        country_id: null,
        photo: 'x',
        team_name: 'Milan',
        team_logo: 't',
      },
    ];

    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Minuti"
          mode="players"
          items={duplicateItems}
          expanded
          expandedItems={duplicateItems}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigateItem={jest.fn()}
        />
      </ThemeProvider>,
    );

    const hasDuplicateKeyWarning = consoleError.mock.calls.some((call) =>
      call.some((value) => String(value).includes('same key')),
    );
    expect(hasDuplicateKeyWarning).toBe(false);
    consoleError.mockRestore();
  });

  it('renders a team row without the player subtitle', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Tiri"
          mode="teams"
          items={[{ id: 't1', name: 'Lazio', logo: 'logo', value: 12.4 }]}
          format={(v) => v.toFixed(1)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigateItem={jest.fn()}
        />
      </ThemeProvider>,
    );

    expect(screen.getByText('Lazio')).toBeTruthy();
    expect(screen.getByText('12.4')).toBeTruthy();
  });
});
