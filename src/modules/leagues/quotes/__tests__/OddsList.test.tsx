import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { OddsList } from '../components/OddsList';
import type { OddsRow } from '../services/schemas';

jest.mock('lucide-react-native', () => new Proxy({}, { get: () => () => null }));

function row(partial: Partial<OddsRow> & { value: number; bookmaker_id: string }): OddsRow {
  return {
    id:
      partial.id ??
      `${partial.bookmaker_id}-${partial.label ?? partial.name ?? 'x'}-${partial.value}`,
    fixture_id: '10',
    market_id: partial.market_id ?? '14',
    bookmaker_id: partial.bookmaker_id,
    bookmaker_name: partial.bookmaker_name ?? `Book ${partial.bookmaker_id}`,
    sort_order: partial.sort_order ?? null,
    label: partial.label ?? null,
    name: partial.name ?? null,
    line: partial.line ?? null,
    probability: partial.probability ?? null,
    value: partial.value,
  };
}

describe('OddsList · standard market (BTTS)', () => {
  const items: OddsRow[] = [
    row({
      bookmaker_id: '9',
      bookmaker_name: 'Unibet',
      label: 'Yes',
      name: 'Yes',
      sort_order: 1,
      value: 1.9,
    }),
    row({
      bookmaker_id: '9',
      bookmaker_name: 'Unibet',
      label: 'No',
      name: 'No',
      sort_order: 2,
      value: 1.8,
    }),
    row({
      bookmaker_id: '2',
      bookmaker_name: 'bet365',
      label: 'Yes',
      name: null,
      sort_order: 0,
      value: 1.95,
    }),
    row({
      bookmaker_id: '2',
      bookmaker_name: 'bet365',
      label: 'No',
      name: null,
      sort_order: 1,
      value: 1.75,
    }),
  ];

  it('renders one card per outcome with the best odd and bookmaker', () => {
    const { getByText } = render(<OddsList items={items} marketId="14" category="Partita" />);
    expect(getByText('Yes')).toBeTruthy();
    expect(getByText('No')).toBeTruthy();
    expect(getByText('1.95')).toBeTruthy(); // best Yes
    expect(getByText('bet365')).toBeTruthy();
    expect(getByText('1.80')).toBeTruthy(); // best No
  });

  it('expands to compare all bookmakers for an outcome', async () => {
    const { getByTestId, findByText } = render(
      <OddsList items={items} marketId="14" category="Partita" />,
    );
    fireEvent.press(getByTestId('quotes.outcome.o:YES|.header'));
    expect(await findByText('1.90')).toBeTruthy(); // Unibet Yes appears in the grid
  });
});

describe('OddsList · over/under lines', () => {
  const items: OddsRow[] = [
    row({ market_id: '80', bookmaker_id: '2', label: 'Over', name: '1.5', line: 1.5, value: 1.3 }),
    row({ market_id: '80', bookmaker_id: '2', label: 'Under', name: '1.5', line: 1.5, value: 3.2 }),
    row({ market_id: '80', bookmaker_id: '2', label: 'Over', name: '2.5', line: 2.5, value: 2.1 }),
    row({
      market_id: '80',
      bookmaker_id: '9',
      label: 'Over',
      name: 'Over',
      line: 2.5,
      value: 2.05,
    }),
    row({ market_id: '80', bookmaker_id: '2', label: 'Under', name: '2.5', line: 2.5, value: 1.8 }),
  ];

  it('renders a line selector and shows the main line outcomes', () => {
    const { getByTestId, getByText } = render(
      <OddsList items={items} marketId="80" category="Partita" />,
    );
    expect(getByTestId('quotes.lineChips')).toBeTruthy();
    expect(getByTestId('quotes.line.1.5')).toBeTruthy();
    expect(getByTestId('quotes.line.2.5')).toBeTruthy();
    // Linea principale = 2.5 (più book): chip label "Over 2.5".
    expect(getByText('Over 2.5')).toBeTruthy();
  });

  it('switches outcomes when another line is selected', () => {
    const { getByTestId, getByText, queryByText } = render(
      <OddsList items={items} marketId="80" category="Partita" />,
    );
    fireEvent.press(getByTestId('quotes.line.1.5'));
    expect(getByText('Over 1.5')).toBeTruthy();
    expect(queryByText('Over 2.5')).toBeNull();
  });

  it('falls back immediately when the selected line disappears', () => {
    const view = render(<OddsList items={items} marketId="80" category="Partita" />);
    fireEvent.press(view.getByTestId('quotes.line.1.5'));
    expect(view.getByText('Over 1.5')).toBeTruthy();

    const onlyMainLine = items.filter((item) => item.line === 2.5);
    view.rerender(<OddsList items={onlyMainLine} marketId="80" category="Partita" />);

    expect(view.queryByText('Over 1.5')).toBeNull();
    expect(view.getByText('Over 2.5')).toBeTruthy();
  });
});

describe('OddsList · player market', () => {
  const items: OddsRow[] = [
    row({
      market_id: '90',
      bookmaker_id: '2',
      label: 'Anytime',
      name: 'Alexander Sorloth',
      value: 2.0,
    }),
    row({
      market_id: '90',
      bookmaker_id: '2',
      label: 'Anytime',
      name: 'Erik Botheim',
      value: 2.37,
    }),
  ];

  it('renders a searchable player list instead of outcome cards', () => {
    const { getByTestId, getByText } = render(
      <OddsList items={items} marketId="90" category="Giocatore" />,
    );
    expect(getByTestId('quotes.playerOdds')).toBeTruthy();
    expect(getByTestId('quotes.player.search')).toBeTruthy();
    expect(getByText('Alexander Sorloth')).toBeTruthy();
    expect(getByText('Erik Botheim')).toBeTruthy();
  });

  it('filters players by search query', () => {
    const { getByTestId, getByText, queryByText } = render(
      <OddsList items={items} marketId="90" category="Giocatore" />,
    );
    fireEvent.changeText(getByTestId('quotes.player.search'), 'botheim');
    expect(getByText('Erik Botheim')).toBeTruthy();
    expect(queryByText('Alexander Sorloth')).toBeNull();
  });
});
