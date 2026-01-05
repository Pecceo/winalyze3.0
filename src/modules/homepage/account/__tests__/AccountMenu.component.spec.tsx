// File: src/modules/homepage/account/__tests__/AccountMenu.component.spec.tsx
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { AccountMenu } from '../components/AccountMenu';
import type { AccountMenuItem } from '../types';

describe('AccountMenu component', () => {
  it('renders items and triggers onPress callbacks', () => {
    const onA = jest.fn();
    const onB = jest.fn();
    const items: AccountMenuItem[] = [
      { id: 'change-email', title: 'Cambia Email', subtitle: 'Aggiorna email', onPress: onA },
      {
        id: 'change-password',
        title: 'Cambia Password',
        subtitle: 'Aggiorna la password',
        onPress: onB,
      },
    ];

    const { getByLabelText } = render(<AccountMenu items={items} />);

    fireEvent.press(getByLabelText('Cambia Email'));
    fireEvent.press(getByLabelText('Cambia Password'));

    expect(onA).toHaveBeenCalledTimes(1);
    expect(onB).toHaveBeenCalledTimes(1);
  });
});
