import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import {
  getBirthDatePickerMaximumDate,
  getBirthDatePickerMinimumDate,
  getBirthDatePickerValue,
  toBirthDateIsoFromDate,
} from '@/core/utils/birthDate';

type OpenAndroidBirthDatePickerOptions = {
  value?: string | null;
  onConfirm: (iso: string) => void;
};

/**
 * Android renders its date picker as a native dialog. Opening it imperatively
 * avoids nesting that dialog inside the app-level birth-date modal.
 */
export function openAndroidBirthDatePicker({
  value,
  onConfirm,
}: OpenAndroidBirthDatePickerOptions): void {
  DateTimePickerAndroid.open({
    value: getBirthDatePickerValue(value),
    mode: 'date',
    display: 'spinner',
    minimumDate: getBirthDatePickerMinimumDate(),
    maximumDate: getBirthDatePickerMaximumDate(),
    onValueChange: (_event, nextDate) => {
      onConfirm(toBirthDateIsoFromDate(nextDate));
    },
  });
}
