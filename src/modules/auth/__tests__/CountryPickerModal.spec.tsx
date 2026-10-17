import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import { CountryPickerModal } from '../components/CountryPickerModal';
import type { Country } from '../services/countries';

const COUNTRIES: Country[] = [
  { id: 1, name: 'Italy', code: 'IT', flagImage: null },
  { id: 2, name: 'Mauritania', code: 'MR', flagImage: null },
  { id: 3, name: 'Germany', code: 'DE', flagImage: null },
];

const baseProps = {
  visible: true,
  countries: COUNTRIES,
  onClose: jest.fn(),
  onSelect: jest.fn(),
};

describe('CountryPickerModal', () => {
  it('distinguishes loading from an empty search result', () => {
    const { getByTestId, getByText, queryByTestId } = render(
      <CountryPickerModal {...baseProps} countries={[]} loading />,
    );

    expect(getByTestId('auth.register.countryModal.loading')).toBeTruthy();
    expect(getByText('Caricamento paesi...')).toBeTruthy();
    expect(queryByTestId('auth.register.countryModal.empty')).toBeNull();
  });

  it('shows a recoverable load error and retries', () => {
    const onRetry = jest.fn();
    const { getByTestId, getByText } = render(
      <CountryPickerModal {...baseProps} countries={[]} hasError onRetry={onRetry} />,
    );

    expect(getByTestId('auth.register.countryModal.error')).toBeTruthy();
    expect(getByText(/Non siamo riusciti a caricare i paesi/)).toBeTruthy();
    fireEvent.press(getByTestId('auth.register.countryModal.retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('returns Italy for the tester query "ita"', () => {
    const { getByTestId, getByText, queryByText } = render(<CountryPickerModal {...baseProps} />);

    fireEvent.changeText(getByTestId('auth.register.countryModal.searchInput'), 'ita');

    expect(getByText('Italy')).toBeTruthy();
    expect(getByText('Mauritania')).toBeTruthy();
    expect(queryByText('Germany')).toBeNull();
  });

  it('returns the selected country from a memoized row', () => {
    const onSelect = jest.fn();
    const { getByTestId } = render(<CountryPickerModal {...baseProps} onSelect={onSelect} />);

    fireEvent.press(getByTestId('auth.register.countryOption.3'));

    expect(onSelect).toHaveBeenCalledWith(COUNTRIES[2]);
  });

  it('clears a previous search whenever the modal is opened again', () => {
    const { getByTestId, rerender } = render(<CountryPickerModal {...baseProps} />);
    const searchInput = getByTestId('auth.register.countryModal.searchInput');

    fireEvent.changeText(searchInput, 'ita');
    expect(searchInput.props.value).toBe('ita');

    rerender(<CountryPickerModal {...baseProps} visible={false} />);
    rerender(<CountryPickerModal {...baseProps} visible />);

    expect(getByTestId('auth.register.countryModal.searchInput').props.value).toBe('');
  });
});
