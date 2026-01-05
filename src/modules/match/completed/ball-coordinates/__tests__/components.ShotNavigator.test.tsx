import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { ShotNavigator } from '../components/ShotNavigator';
import { bc } from '../i18n/register';

describe('ShotNavigator', () => {
  it('mostra etichetta corretta con indice corrente e totale', () => {
    const { getByText } = render(
      <ShotNavigator index={0} total={5} onPrev={jest.fn()} onNext={jest.fn()} />,
    );

    const expected = bc('navigator.label', 'Tiro {x} di {y}')
      .replace('{x}', '1')
      .replace('{y}', '5');

    expect(getByText(expected)).toBeTruthy();
  });

  it('invoca onPrev e onNext quando si premono i pulsanti', () => {
    const onPrev = jest.fn();
    const onNext = jest.fn();

    const { getByText } = render(
      <ShotNavigator index={1} total={3} onPrev={onPrev} onNext={onNext} />,
    );

    fireEvent.press(getByText('◀'));
    fireEvent.press(getByText('▶'));

    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
