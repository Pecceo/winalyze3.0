// File: src/modules/match/upcoming/headtohead/__tests__/TeamLogo.test.tsx
// Descrizione: Test del logo squadra con ripiego a iniziale.
// Responsabilità: Pinnare i tre casi di logo assente, che sono quelli che rompono la UI.

import { render, screen } from '@testing-library/react-native';
import React from 'react';

import { TeamLogo } from '../components/TeamLogo';

describe('<TeamLogo />', () => {
  it('mostra l immagine quando il logo c e', () => {
    render(
      <TeamLogo team={{ name: 'Inter', logo: 'https://cdn/inter.png' }} size={24} testID="logo" />,
    );
    expect(screen.getByTestId('logo').props.source).toEqual({ uri: 'https://cdn/inter.png' });
    expect(screen.queryByText('I')).toBeNull();
  });

  it('ripiega sull iniziale maiuscola quando il logo e null', () => {
    render(<TeamLogo team={{ name: 'inter', logo: null }} size={24} testID="logo" />);
    expect(screen.getByText('I')).toBeTruthy();
  });

  // Il campo arriva dal DB come stringa: vuota e' il caso reale, non null.
  it('ripiega sull iniziale quando il logo e stringa vuota', () => {
    render(<TeamLogo team={{ name: 'Milan', logo: '' }} size={24} testID="logo" />);
    expect(screen.getByText('M')).toBeTruthy();
  });

  it('espone il nome squadra all accessibilita in entrambi i casi', () => {
    const { rerender } = render(
      <TeamLogo team={{ name: 'Inter', logo: 'https://cdn/inter.png' }} size={24} testID="logo" />,
    );
    expect(screen.getByTestId('logo').props.accessibilityLabel).toBe('Inter');
    rerender(<TeamLogo team={{ name: 'Inter', logo: null }} size={24} testID="logo" />);
    expect(screen.getByTestId('logo').props.accessibilityLabel).toBe('Inter');
  });
});
