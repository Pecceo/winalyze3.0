/* eslint-disable @typescript-eslint/no-require-imports */
import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import RefereeDetailRoute from '../index';

const mockUseLocalSearchParams = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    back: () => mockBack(),
    replace: (href: string) => mockReplace(href),
  },
  useLocalSearchParams: () => mockUseLocalSearchParams(),
}));

jest.mock('@/core/theme', () => ({
  theme: {
    colors: {
      background: '#101010',
    },
  },
}));

jest.mock('@/shared/ui/states', () => {
  const React = require('react');
  const { Pressable, Text, View } = require('react-native');

  return {
    AppEmptyState: ({
      actionLabel,
      onAction,
      onSecondaryAction,
      secondaryActionLabel,
      subtitle,
      title,
    }: {
      actionLabel?: string;
      onAction?: () => void;
      onSecondaryAction?: () => void;
      secondaryActionLabel?: string;
      subtitle?: string;
      title: string;
    }) => (
      <View testID="empty-state">
        <Text>{title}</Text>
        {subtitle ? <Text>{subtitle}</Text> : null}
        {actionLabel ? (
          <Pressable onPress={onAction}>
            <Text>{actionLabel}</Text>
          </Pressable>
        ) : null}
        {secondaryActionLabel ? (
          <Pressable onPress={onSecondaryAction}>
            <Text>{secondaryActionLabel}</Text>
          </Pressable>
        ) : null}
      </View>
    ),
  };
});

describe('referee detail route gate', () => {
  beforeEach(() => {
    mockUseLocalSearchParams.mockReturnValue({ id: '42' });
    mockReplace.mockClear();
    mockBack.mockClear();
  });

  it('renders an explicit unavailable state instead of a placeholder screen', () => {
    const { getByTestId, getByText } = render(<RefereeDetailRoute />);

    expect(getByTestId('empty-state')).toBeTruthy();
    expect(getByText('Dettaglio arbitro non disponibile')).toBeTruthy();
    expect(
      getByText(
        "L'arbitro 42 non ha ancora una scheda dettaglio disponibile in questa release. Usa la sezione Arbitri di una lega per consultare i dati disponibili.",
      ),
    ).toBeTruthy();
  });

  it('routes the primary and secondary actions to recovery paths', () => {
    const { getByText } = render(<RefereeDetailRoute />);

    fireEvent.press(getByText('Apri home'));
    fireEvent.press(getByText('Torna indietro'));

    expect(mockReplace).toHaveBeenCalledWith('/');
    expect(mockBack).toHaveBeenCalled();
  });
});
