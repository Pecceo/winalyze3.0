// File: src/modules/match/upcoming/headtohead/__tests__/DeltaBar.test.tsx
// Descrizione: Test della mini barra divergente.
// Responsabilità: Pinnare da quale lato dell'asse cade il riempimento e la saturazione.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { DeltaBar } from '../components/DeltaBar';
import { styleOf } from '../lib/styleTestUtils';

describe('<DeltaBar />', () => {
  it('riempie a destra dell asse uno scarto positivo', () => {
    render(<DeltaBar delta={0.25} scale={0.5} testID="bar" />);
    expect(screen.getByTestId('bar.half.right').props.children).toBeTruthy();
    expect(screen.getByTestId('bar.half.left').props.children).toBeFalsy();
    expect(styleOf('bar.fill').width).toBe('50%');
  });

  it('riempie a sinistra dell asse uno scarto negativo', () => {
    render(<DeltaBar delta={-0.25} scale={0.5} testID="bar" />);
    expect(screen.getByTestId('bar.half.left').props.children).toBeTruthy();
    expect(screen.getByTestId('bar.half.right').props.children).toBeFalsy();
    expect(styleOf('bar.fill').width).toBe('50%');
    // Il ripieno negativo e' ancorato all'asse, cioe' al bordo destro della semibarra.
    expect(styleOf('bar.half.left').alignItems).toBe('flex-end');
  });

  it('satura al fondo scala invece di sfondare', () => {
    render(<DeltaBar delta={0.9} scale={0.5} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('100%');
  });

  it('non rende alcun riempimento con scarto nullo', () => {
    render(<DeltaBar delta={0} scale={0.5} testID="bar" />);
    expect(screen.queryByTestId('bar.fill')).toBeNull();
  });

  it('usa colori diversi nelle due direzioni', () => {
    render(<DeltaBar delta={0.25} scale={0.5} testID="up" />);
    const up = styleOf('up.fill').backgroundColor;
    screen.unmount();
    render(<DeltaBar delta={-0.25} scale={0.5} testID="down" />);
    expect(styleOf('down.fill').backgroundColor).not.toBe(up);
  });

  it('non divide per zero quando il fondo scala e nullo', () => {
    render(<DeltaBar delta={0.25} scale={0} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('100%');
  });

  it('non divide per zero quando il fondo scala e negativo', () => {
    render(<DeltaBar delta={0.25} scale={-0.1} testID="bar" />);
    expect(styleOf('bar.fill').width).toBe('100%');
  });
});
