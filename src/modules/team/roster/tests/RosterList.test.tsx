import { ThemeProvider } from '@shopify/restyle';
import { render } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { RosterList } from '../components/RosterList';
import type { Player } from '../types';

jest.mock('@/shared/list/VirtualList', () => ({
  VirtualList: ({
    renderItem,
    data,
  }: {
    renderItem: (args: { item: unknown }) => React.ReactElement | null;
    data: Array<{ key?: string }>;
  }) => {
    const ReactActual = jest.requireActual('react');
    return (
      <>
        {data.map((item, idx) => (
          <ReactActual.Fragment key={item.key ?? String(idx)}>
            {renderItem({ item })}
          </ReactActual.Fragment>
        ))}
      </>
    );
  },
}));

jest.mock('../i18n/register', () => ({
  tr: (_k: string, fallback: string) => fallback,
}));

const players: Player[] = [
  { id: '1', display_name: 'A', jersey: 1, captain: false, role: 'Goalkeeper', country: null },
  { id: '2', display_name: 'B', jersey: 2, captain: false, role: 'Defender', country: null },
];

describe('RosterList', () => {
  it('renderizza senza gruppi', () => {
    const screen = render(
      <ThemeProvider theme={baseTheme}>
        <RosterList data={players} grouped={false} />
      </ThemeProvider>,
    );
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('B')).toBeTruthy();
  });

  it('renderizza con gruppi e headers', () => {
    const screen = render(
      <ThemeProvider theme={baseTheme}>
        <RosterList data={players} grouped />
      </ThemeProvider>,
    );
    // headers (fallback)
    expect(screen.getByText('Portieri')).toBeTruthy();
    expect(screen.getByText('Difensori')).toBeTruthy();
    expect(screen.getByText('A')).toBeTruthy();
    expect(screen.getByText('B')).toBeTruthy();
  });
});
