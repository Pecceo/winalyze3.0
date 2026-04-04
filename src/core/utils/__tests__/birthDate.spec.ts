import {
  formatBirthDate,
  getBirthDatePickerMinimumDate,
  getBirthDatePickerValue,
  parseBirthDateInput,
  toBirthDateIsoFromDate,
} from '../birthDate';

describe('birthDate helpers', () => {
  it('round-trips picker dates to ISO and display format', () => {
    const pickerDate = new Date(1994, 6, 15, 12);
    const iso = toBirthDateIsoFromDate(pickerDate);

    expect(iso).toBe('1994-07-15');
    expect(formatBirthDate(iso)).toBe('15-07-1994');
    expect(getBirthDatePickerValue(iso).getDate()).toBe(15);
  });

  it('keeps manual input parsing compatible with the saved ISO format', () => {
    expect(parseBirthDateInput('15-07-1994')?.iso).toBe('1994-07-15');
  });

  it('keeps the picker minimum year anchored to 1900', () => {
    const minimum = getBirthDatePickerMinimumDate();
    expect(minimum.getFullYear()).toBe(1900);
    expect(minimum.getMonth()).toBe(0);
    expect(minimum.getDate()).toBe(1);
  });
});
