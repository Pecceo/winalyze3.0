// File: src/modules/homepage/shared/components/__tests__/TabBar.spec.tsx
// Descrizione: Test base di rendering e interazione per TabBar.

import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { TabBar, type TabItem } from '@/modules/homepage/shared/components/TabBar';

const ITEMS: Array<TabItem<'a' | 'b'>> = [
  {
    key: 'a',
    label: 'Prima',
    activeIcon: 'https://example.com/a-active.png',
    inactiveIcon: 'https://example.com/a.png',
  },
  {
    key: 'b',
    label: 'Seconda',
    activeIcon: 'https://example.com/b-active.png',
    inactiveIcon: 'https://example.com/b.png',
  },
];

describe('TabBar', () => {
  it('renderizza le label e attiva il callback al tap', () => {
    const onChange = jest.fn();

    const { getByLabelText } = render(
      <TabBar items={ITEMS} activeKey="a" onChange={onChange} testID="tabbar" />,
    );

    // Tappa sulla seconda tab
    const btnSeconda = getByLabelText('Seconda');
    fireEvent.press(btnSeconda);

    expect(onChange).toHaveBeenCalledWith('b');
  });
});
