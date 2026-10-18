// File: src/modules/match/upcoming/headtohead/__tests__/MinuteRing.test.tsx
// Descrizione: Test dell'anello del minuto medio.
// Responsabilità: Pinnare il valore al centro e il ripiego quando il minuto manca.

import { render, screen } from '@testing-library/react-native';
import React from 'react';
import { View } from 'react-native';

import { MinuteRing } from '../components/MinuteRing';

const SvgMock = (props: React.ComponentProps<typeof View>) => <View {...props} />;

jest.mock('react-native-svg', () => ({
  __esModule: true,
  default: SvgMock,
  Circle: SvgMock,
}));

describe('<MinuteRing />', () => {
  it('mostra il minuto con l apostrofo', () => {
    render(<MinuteRing minute={27} testID="ring" />);
    expect(screen.getByText("27'")).toBeTruthy();
  });

  it('ripiega su un tratto quando il minuto manca', () => {
    render(<MinuteRing minute={null} testID="ring" />);
    expect(screen.getByText('—')).toBeTruthy();
  });

  it('espone il minuto all accessibilita', () => {
    render(<MinuteRing minute={27} testID="ring" />);
    expect(String(screen.getByTestId('ring').props.accessibilityLabel)).toContain('27');
  });
});
