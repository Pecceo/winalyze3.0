// File: src/modules/leagues/quotes/__tests__/outcomeModel.test.ts
// Descrizione: Test del motore di normalizzazione outcome (offset bookmaker, linee, giocatori, valore).

import type { OddsRow } from '../services/schemas';
import { buildOutcomeView, classifyMarket, formatLine, toBetNotation } from '../utils/outcomeModel';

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

describe('outcomeModel · toBetNotation', () => {
  it('maps home/draw/away and double chance to 1/X/2 notation', () => {
    expect(toBetNotation('Home')).toBe('1');
    expect(toBetNotation('Draw')).toBe('X');
    expect(toBetNotation('Away')).toBe('2');
    expect(toBetNotation('Tie')).toBe('X');
    expect(toBetNotation('Home/Draw')).toBe('1/X');
    expect(toBetNotation('Draw/Away')).toBe('X/2');
  });
});

describe('outcomeModel · bookmaker offset (bet365)', () => {
  it('groups BTTS by label regardless of null name and shifted sort_order', () => {
    // Bookmaker "standard": name=Yes/No, sort_order 1/2.
    // Bookmaker "bet365": name=null, sort_order 0/1 (offset). Deve comunque allinearsi.
    const rows: OddsRow[] = [
      row({ bookmaker_id: '9', label: 'Yes', name: 'Yes', sort_order: 1, value: 1.9 }),
      row({ bookmaker_id: '9', label: 'No', name: 'No', sort_order: 2, value: 1.8 }),
      row({ bookmaker_id: '2', label: 'Yes', name: null, sort_order: 0, value: 1.95 }),
      row({ bookmaker_id: '2', label: 'No', name: null, sort_order: 1, value: 1.75 }),
    ];

    const view = buildOutcomeView({ marketId: '14', category: 'Partita', rows });

    expect(view.kind).toBe('binary');
    expect(view.groups).toHaveLength(2);
    // Ordine canonico: Yes prima di No.
    expect(view.groups[0]?.notation).toBe('Yes');
    expect(view.groups[1]?.notation).toBe('No');
    // Yes raggruppa entrambi i bookmaker; best = 1.95 (bet365).
    expect(view.groups[0]?.bookmakerCount).toBe(2);
    expect(view.groups[0]?.best.value).toBe(1.95);
    expect(view.groups[0]?.best.bookmakerName).toBe('Book 2');
    expect(view.groups[0]?.tone).toBe('pos');
    expect(view.groups[1]?.tone).toBe('neg');
  });
});

describe('outcomeModel · over/under with lines', () => {
  const rows: OddsRow[] = [
    // Linea 1.5 (2 book)
    row({
      market_id: '80',
      bookmaker_id: '2',
      label: 'Over',
      name: '1.5',
      sort_order: 0,
      line: 1.5,
      value: 1.3,
    }),
    row({
      market_id: '80',
      bookmaker_id: '2',
      label: 'Under',
      name: '1.5',
      sort_order: 1,
      line: 1.5,
      value: 3.2,
    }),
    // Linea 2.5 (3 book → più liquida = main line)
    row({
      market_id: '80',
      bookmaker_id: '2',
      label: 'Over',
      name: '2.5',
      sort_order: 0,
      line: 2.5,
      value: 2.1,
    }),
    row({
      market_id: '80',
      bookmaker_id: '9',
      label: 'Over',
      name: 'Over',
      sort_order: 1,
      line: 2.5,
      value: 2.05,
    }),
    row({
      market_id: '80',
      bookmaker_id: '2',
      label: 'Under',
      name: '2.5',
      sort_order: 1,
      line: 2.5,
      value: 1.8,
    }),
  ];

  it('detects over_under, extracts lines and picks the most liquid main line', () => {
    const view = buildOutcomeView({ marketId: '80', category: 'Partita', rows });
    expect(view.kind).toBe('over_under');
    expect(view.hasLines).toBe(true);
    expect(view.lines).toEqual([1.5, 2.5]);
    expect(view.mainLine).toBe(2.5); // 3 book vs 2
  });

  it('groups Over across bookmakers on the same line and orders Over before Under', () => {
    const view = buildOutcomeView({ marketId: '80', category: 'Partita', rows });
    const line25 = view.groups.filter((g) => g.line === 2.5);
    expect(line25.map((g) => g.notation)).toEqual(['Over', 'Under']);
    const over = line25.find((g) => g.notation === 'Over');
    expect(over?.bookmakerCount).toBe(2);
    expect(over?.best.value).toBe(2.1);
  });
});

describe('outcomeModel · player markets', () => {
  it('groups by player name (not sort_order) and sorts by best odd ascending', () => {
    const rows: OddsRow[] = [
      row({
        market_id: '90',
        bookmaker_id: '2',
        label: 'Anytime',
        name: 'Erik Botheim',
        sort_order: 0,
        value: 2.37,
      }),
      row({
        market_id: '90',
        bookmaker_id: '2',
        label: 'Anytime',
        name: 'Alexander Sorloth',
        sort_order: 0,
        value: 2.0,
      }),
      row({
        market_id: '90',
        bookmaker_id: '2',
        label: 'Anytime',
        name: 'Kasper Hogh',
        sort_order: 1,
        value: 1.8,
      }),
      row({
        market_id: '90',
        bookmaker_id: '2',
        label: 'Anytime',
        name: 'Nikola Vasic',
        sort_order: 1,
        value: 1.72,
      }),
    ];
    const view = buildOutcomeView({ marketId: '90', category: 'Giocatore', rows });
    expect(view.kind).toBe('player');
    expect(view.groups).toHaveLength(4);
    // Ordinati per quota crescente (favoriti prima).
    expect(view.groups.map((g) => g.notation)).toEqual([
      'Nikola Vasic',
      'Kasper Hogh',
      'Alexander Sorloth',
      'Erik Botheim',
    ]);
    expect(view.groups[0]?.subtitle).toBe('Anytime');
  });
});

describe('outcomeModel · value edge', () => {
  it('flags the outcome whose best odd most beats the consensus', () => {
    const rows: OddsRow[] = [
      // Home: best 2.60 vs consensus ~2.00 → edge alto
      row({ market_id: '1', bookmaker_id: '2', label: 'Home', sort_order: 0, value: 2.6 }),
      row({ market_id: '1', bookmaker_id: '9', label: 'Home', sort_order: 1, value: 2.0 }),
      row({ market_id: '1', bookmaker_id: '16', label: 'Home', sort_order: 1, value: 1.98 }),
      // Draw: best allineato al consenso
      row({ market_id: '1', bookmaker_id: '2', label: 'Draw', sort_order: 1, value: 3.4 }),
      row({ market_id: '1', bookmaker_id: '9', label: 'Draw', sort_order: 2, value: 3.4 }),
      row({ market_id: '1', bookmaker_id: '16', label: 'Draw', sort_order: 2, value: 3.35 }),
      // Away
      row({ market_id: '1', bookmaker_id: '2', label: 'Away', sort_order: 2, value: 2.5 }),
      row({ market_id: '1', bookmaker_id: '9', label: 'Away', sort_order: 3, value: 2.55 }),
      row({ market_id: '1', bookmaker_id: '16', label: 'Away', sort_order: 3, value: 2.5 }),
    ];
    const view = buildOutcomeView({ marketId: '1', category: 'Partita', rows });
    expect(view.kind).toBe('ternary');
    expect(view.groups.map((g) => g.notation)).toEqual(['1', 'X', '2']);
    const home = view.groups.find((g) => g.notation === '1');
    expect(home?.isBestValue).toBe(true);
    expect(view.groups.filter((g) => g.isBestValue)).toHaveLength(1);
  });
});

describe('outcomeModel · classify + formatLine', () => {
  it('classifies handicap when a signed line is present with team labels', () => {
    const rows: OddsRow[] = [
      row({
        market_id: '6',
        bookmaker_id: '2',
        label: 'Home',
        sort_order: 0,
        line: -0.5,
        value: 1.85,
      }),
      row({
        market_id: '6',
        bookmaker_id: '2',
        label: 'Away',
        sort_order: 1,
        line: 0.5,
        value: 1.95,
      }),
    ];
    expect(classifyMarket({ category: 'Partita', rows })).toBe('handicap');
    expect(formatLine(-0.5, 'handicap')).toBe('-0.5');
    expect(formatLine(0.5, 'handicap')).toBe('+0.5');
    expect(formatLine(0, 'handicap')).toBe('0');
    expect(formatLine(2.5, 'over_under')).toBe('2.5');
  });
});
