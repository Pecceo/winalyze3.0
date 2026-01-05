// File: src/modules/leagues/quotes/__tests__/StatPicker.test.tsx
// Descrizione: Test del componente StatPicker (emissione onPick e rendering labels i18n).
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { StatPicker } from '../components/StatPicker';

describe('StatPicker', () => {
  it('emits onPick quando una statistica viene premuta', () => {
    const onPick = jest.fn();
    const items = ['tiri', 'tiriInPorta'] as const;
    const { getByText } = render(<StatPicker items={[...items]} onPick={onPick} />);

    fireEvent.press(getByText('Tiri in Porta'));
    expect(onPick).toHaveBeenCalledWith('tiriInPorta');
  });
});
