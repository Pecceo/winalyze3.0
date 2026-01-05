import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';
// Snapshot renderer non necessario, rimuoviamo import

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
  it('renders title and rows, calls onMore', () => {
    const onMore = jest.fn();
    const onNav = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Gol"
          items={items}
          format={(v) => String(v)}
          onMore={onMore}
          onLess={jest.fn()}
          onNavigatePlayer={onNav}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('Gol')).toBeTruthy();
    fireEvent.press(screen.getByText('Mostra Altro'));
    expect(onMore).toHaveBeenCalled();
  });

  it('renders list content without snapshot', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Gol"
          items={items}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={jest.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText('Gol')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
  });

  it('invokes onNavigatePlayer on player press', () => {
    const onNav = jest.fn();
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Gol"
          items={items}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={onNav}
        />
      </ThemeProvider>,
    );
    fireEvent.press(screen.getByText('A'));
    expect(onNav).toHaveBeenCalled();
  });

  it('renders empty state when no items', () => {
    render(
      <ThemeProvider theme={baseTheme}>
        <CategorySection
          title="Assist"
          items={[]}
          format={(v) => String(v)}
          onMore={jest.fn()}
          onLess={jest.fn()}
          onNavigatePlayer={jest.fn()}
        />
      </ThemeProvider>,
    );
    expect(screen.getByText(/Nessun dato disponibile/)).toBeTruthy();
  });
});
