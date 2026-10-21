import DateTimePicker from '@react-native-community/datetimepicker';
import { Check, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Modal, Portal } from 'react-native-paper';

import { useLocale } from '@/core/i18n';
import { Text, useAppTheme, useThemeMode } from '@/core/theme';
import {
  formatBirthDate,
  getBirthDatePickerMaximumDate,
  getBirthDatePickerMinimumDate,
  getBirthDatePickerValue,
  toBirthDateIsoFromDate,
} from '@/core/utils/birthDate';

type Props = {
  visible: boolean;
  title: string;
  confirmLabel: string;
  value?: string | null;
  error?: string;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (iso: string) => void | Promise<void>;
};

const LOCALE_BY_LANGUAGE = {
  de: 'de-DE',
  en: 'en-US',
  es: 'es-ES',
  fr: 'fr-FR',
  it: 'it-IT',
  pt: 'pt-PT',
} as const;

export function BirthDatePickerDialog({
  visible,
  title,
  confirmLabel,
  value,
  error,
  loading = false,
  onClose,
  onConfirm,
}: Props) {
  const theme = useAppTheme();
  const { resolvedMode } = useThemeMode();
  const locale = useLocale();
  const [draftDate, setDraftDate] = useState(() => getBirthDatePickerValue(value));
  const closeIconSize = Math.round(theme.fontSizes.xl);
  const confirmIconSize = Math.round(theme.fontSizes.md);

  useEffect(() => {
    if (!visible) return;
    setDraftDate(getBirthDatePickerValue(value));
  }, [value, visible]);

  const pickerLocale = LOCALE_BY_LANGUAGE[locale] ?? LOCALE_BY_LANGUAGE.en;
  const selectedLabel = formatBirthDate(toBirthDateIsoFromDate(draftDate)) ?? '';

  const styles = useMemo(() => {
    const next: {
      confirmButton: ViewStyle;
      container: ViewStyle;
      errorText: TextStyle;
      form: ViewStyle;
      header: ViewStyle;
      pickerWrap: ViewStyle;
      preview: TextStyle;
      previewLabel: TextStyle;
      title: TextStyle;
    } = {
      confirmButton: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
      },
      container: { backgroundColor: theme.colors.background, flex: 1 },
      errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
      form: { gap: theme.spacing.lg, padding: theme.spacing.xl },
      header: {
        backgroundColor: theme.colors.surface,
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
      pickerWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        overflow: 'hidden',
        paddingVertical: theme.spacing.md,
      },
      preview: {
        color: theme.colors.textPrimary,
        fontSize: theme.fontSizes.lg,
        fontWeight: '700',
      },
      previewLabel: {
        color: theme.colors.textSecondary,
        fontSize: theme.fontSizes.sm,
        textTransform: 'uppercase',
      },
      title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    };

    return next;
  }, [theme]);

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.Action
            icon={() => <X size={closeIconSize} color={theme.colors.textPrimary} />}
            onPress={onClose}
            testID="auth.register.birthDateModal.close"
          />
          <Appbar.Content title={title} titleStyle={styles.title} />
        </Appbar.Header>

        <View style={styles.form} testID="auth.register.birthDateModal">
          <View>
            <Text variant="caption" style={styles.previewLabel}>
              {title}
            </Text>
            <Text variant="label" style={styles.preview}>
              {selectedLabel}
            </Text>
          </View>

          {error ? (
            <Text variant="caption" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <View style={styles.pickerWrap}>
            <DateTimePicker
              value={draftDate}
              mode="date"
              display="spinner"
              locale={pickerLocale}
              textColor={theme.colors.textPrimary}
              accentColor={theme.colors.accent}
              themeVariant={resolvedMode}
              minimumDate={getBirthDatePickerMinimumDate()}
              maximumDate={getBirthDatePickerMaximumDate()}
              testID="auth.register.birthDatePicker"
              onChange={(_event, nextDate) => {
                if (nextDate) {
                  setDraftDate(nextDate);
                }
              }}
            />
          </View>

          <Button
            mode="outlined"
            onPress={() => onConfirm(toBirthDateIsoFromDate(draftDate))}
            style={styles.confirmButton}
            textColor={theme.colors.accent}
            disabled={loading}
            loading={loading}
            testID="auth.register.birthDateConfirm"
            icon={() => <Check size={confirmIconSize} color={theme.colors.accent} />}
          >
            {confirmLabel}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}
