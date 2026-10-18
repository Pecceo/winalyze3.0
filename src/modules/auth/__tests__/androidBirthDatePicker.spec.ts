import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { openAndroidBirthDatePicker } from '../utils/androidBirthDatePicker';

jest.mock('@react-native-community/datetimepicker', () => ({
  DateTimePickerAndroid: {
    open: jest.fn(),
  },
}));

describe('openAndroidBirthDatePicker', () => {
  it('commits the selected native date without an app-level second confirmation', () => {
    const onConfirm = jest.fn();

    openAndroidBirthDatePicker({
      value: '1990-02-01',
      onConfirm,
    });

    expect(DateTimePickerAndroid.open).toHaveBeenCalledTimes(1);
    const options = jest.mocked(DateTimePickerAndroid.open).mock.calls[0]?.[0];

    expect(options).toMatchObject({
      mode: 'date',
      display: 'spinner',
    });

    options?.onValueChange?.(
      { nativeEvent: { timestamp: 0, utcOffset: 0 } },
      new Date(1988, 6, 9, 12),
    );

    expect(onConfirm).toHaveBeenCalledWith('1988-07-09');
  });
});
