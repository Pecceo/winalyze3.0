// File: src/modules/match/upcoming/headtohead/__tests__/SurplusBar.test.tsx
// Descrizione: Test della barra del sorpasso.
// Responsabilità: Pinnare che il riempimento copra SOLO il tratto fra baseline e valore,
// in entrambe le direzioni, e che la tacca stia sulla baseline.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import type { ViewStyle } from 'react-native';

import { SurplusBar } from '../components/SurplusBar';

const flat = (style: unknown): ViewStyle[] =>
  Array.isArray(style) ? style.flatMap(flat) : style ? [style as ViewStyle] : [];

const styleOf = (testID: string): ViewStyle =>
  Object.assign({}, ...flat(screen.getByTestId(testID).props.style)) as ViewStyle;

describe('<SurplusBar />', () => {
  it('riempie da baseline a valore quando il valore e sopra', () => {
    render(<SurplusBar value={0.83} baseline={0.55} testID="bar" />);
    const fill = styleOf('bar.fill');
    expect(fill.left).toBe('55%');
    expect(fill.width).toBe('28%');
  });

  it('riempie da valore a baseline quando il valore e sotto', () => {
    render(<SurplusBar value={0.25} baseline={0.44} testID="bar" />);
    const fill = styleOf('bar.fill');
    expect(fill.left).toBe('25%');
    expect(fill.width).toBe('19%');
  });

  // Il colore e' l'unica cosa che distingue un sorpasso da un ritardo: se i due
  // rami usassero lo stesso colore la barra mentirebbe.
  it('usa colori diversi nelle due direzioni', () => {
    render(<SurplusBar value={0.83} baseline={0.55} testID="up" />);
    const up = styleOf('up.fill').backgroundColor;
    screen.unmount();
    render(<SurplusBar value={0.25} baseline={0.44} testID="down" />);
    const down = styleOf('down.fill').backgroundColor;
    expect(up).not.toBe(down);
  });

  it('mette la tacca sulla baseline, non sul valore', () => {
    render(<SurplusBar value={0.83} baseline={0.55} testID="bar" />);
    expect(styleOf('bar.tick').left).toBe('55%');
  });

  it('non riempie nulla quando valore e baseline coincidono', () => {
    render(<SurplusBar value={0.6} baseline={0.6} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('0%');
  });

  it('satura agli estremi senza uscire dalla traccia', () => {
    render(<SurplusBar value={1} baseline={0} testID="bar" />);
    const fill = styleOf('bar.fill');
    expect(fill.left).toBe('0%');
    expect(fill.width).toBe('100%');
  });
});
