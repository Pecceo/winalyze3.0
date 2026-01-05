// File: src/modules/match/upcoming/combined-formations/__tests__/components.ControlCard.test.tsx
// Descrizione: Test di rendering e interazione per ControlCard.
// Responsabilità: Validare toggling di x90 e presenza header.
// Utilizzo: Eseguito in suite Jest del modulo.

import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

import { ControlCard } from '@/modules/match/upcoming/combined-formations/components/ControlCard';

describe('ControlCard component', () => {
  test('renders and toggles x90', () => {
    const setActiveStatType = jest.fn();
    const setIsX90Mode = jest.fn();
    const { getAllByText, getByText } = render(
      <ControlCard
        activeStatType="FALLI_FATTI"
        setActiveStatType={setActiveStatType}
        isX90Mode={false}
        setIsX90Mode={setIsX90Mode}
      />,
    );
    expect(getAllByText(/Statistiche/i).length).toBeGreaterThan(0);
    fireEvent.press(getByText(/x90/i));
    expect(setIsX90Mode).toHaveBeenCalledWith(true);
  });
});
