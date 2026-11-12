import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';
import { Keyboard, Platform, StyleSheet } from 'react-native';

import { BirthDatePickerDialog } from '../components/BirthDatePickerDialog';

jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual('react-native') as typeof import('react-native');
  return { __esModule: true, default: View };
});

jest.mock('@/core/theme/mode', () => ({
  ...jest.requireActual('@/core/theme/mode'),
  useThemeMode: () => ({ resolvedMode: 'dark' }),
}));

const originalPlatformOs = Platform.OS;
const baseProps = {
  visible: true,
  title: 'Data di nascita',
  confirmLabel: 'Conferma data',
  value: '1990-02-01',
  onClose: jest.fn(),
  onConfirm: jest.fn(),
};

describe('BirthDatePickerDialog on iOS', () => {
  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'ios' });
    jest.useFakeTimers({ now: new Date(2026, 10, 3, 15) });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    Object.defineProperty(Platform, 'OS', { configurable: true, value: originalPlatformOs });
  });

  it('preserves the native dark spinner and the inclusive 1900-to-today bounds', () => {
    const { getByTestId } = render(<BirthDatePickerDialog {...baseProps} />);
    const picker = getByTestId('auth.register.birthDatePicker');

    expect(picker.props).toMatchObject({ mode: 'date', display: 'spinner', themeVariant: 'dark' });
    expect(picker.props.minimumDate).toEqual(new Date(1900, 0, 1, 12));
    expect(picker.props.maximumDate).toEqual(new Date(2026, 10, 3, 12));
    expect(picker.props.value).toEqual(new Date(1990, 1, 1, 12));
  });

  it('keeps selection as a draft until confirmation and converts the local date to ISO', () => {
    const onConfirm = jest.fn();
    const { getByTestId, getByText } = render(
      <BirthDatePickerDialog {...baseProps} onConfirm={onConfirm} />,
    );

    fireEvent(
      getByTestId('auth.register.birthDatePicker'),
      'change',
      {},
      new Date(2000, 1, 29, 12),
    );
    expect(getByText('29-02-2000')).toBeTruthy();
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.press(getByTestId('auth.register.birthDateConfirm'));
    expect(onConfirm).toHaveBeenCalledWith('2000-02-29');
  });

  it('discards an unconfirmed draft when the dialog is closed and opened again', () => {
    const onClose = jest.fn();
    const { getByTestId, rerender } = render(
      <BirthDatePickerDialog {...baseProps} onClose={onClose} />,
    );
    fireEvent(getByTestId('auth.register.birthDatePicker'), 'change', {}, new Date(2001, 6, 9, 12));
    fireEvent.press(getByTestId('auth.register.birthDateModal.close'));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<BirthDatePickerDialog {...baseProps} visible={false} />);
    rerender(<BirthDatePickerDialog {...baseProps} />);
    expect(getByTestId('auth.register.birthDatePicker').props.value).toEqual(
      new Date(1990, 1, 1, 12),
    );
    expect(baseProps.onConfirm).not.toHaveBeenCalled();
  });

  it('blocks confirmation while pending and retains the error message', () => {
    const onConfirm = jest.fn();
    const { getByTestId, getByText } = render(
      <BirthDatePickerDialog {...baseProps} loading error="Riprova" onConfirm={onConfirm} />,
    );

    expect(getByText('Riprova')).toBeTruthy();
    expect(getByTestId('auth.register.birthDateConfirm')).toBeDisabled();
    fireEvent.press(getByTestId('auth.register.birthDateConfirm'));
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('isolates presentation from the form keyboard and supports native dismissal', () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss');
    const onClose = jest.fn();
    const { getByTestId } = render(<BirthDatePickerDialog {...baseProps} onClose={onClose} />);
    const modal = getByTestId('auth.register.birthDateNativeModal');

    expect(modal.props.presentationStyle).toBe('fullScreen');
    fireEvent(modal, 'show');
    expect(dismiss).toHaveBeenCalledTimes(1);
    fireEvent(modal, 'requestClose');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps overflow reachable without allowing parent scrolling to steal wheel gestures', () => {
    // These are layout/gesture contracts; Jest cannot measure native iPhone rendering.
    const { getByTestId, getByRole, getByText } = render(<BirthDatePickerDialog {...baseProps} />);
    const scroll = getByTestId('auth.register.birthDateModal.scroll');
    const picker = getByTestId('auth.register.birthDatePicker');

    expect(scroll.props.canCancelContentTouches).toBe(false);
    expect(scroll.props.removeClippedSubviews).toBe(false);
    expect(scroll.props.scrollEnabled).not.toBe(false);
    expect(StyleSheet.flatten(picker.props.style)).toMatchObject({ flexShrink: 0, width: '100%' });
    expect(getByRole('header').props.numberOfLines).toBeUndefined();
    expect(getByText('Conferma data').props.numberOfLines).toBeUndefined();
    expect(getByText('Conferma data').props.allowFontScaling).not.toBe(false);
  });
});
