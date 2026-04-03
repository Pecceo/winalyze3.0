// File: src/modules/auth/components/AuthTextField.tsx
// Descrizione: Campo testo con label ed errori per Auth.

import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

type AuthTextFieldProps = {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  accessibilityLabel?: string;
  textContentType?: 'emailAddress' | 'password' | 'username' | 'none';
  autoComplete?: 'email' | 'password' | 'username' | 'off';
};

export function AuthTextField({
  label,
  placeholder,
  value,
  onChangeText,
  onBlur,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  secureTextEntry,
  leftAccessory,
  rightAccessory,
  accessibilityLabel,
  textContentType,
  autoComplete,
}: AuthTextFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  const styles = createStyles(theme, Boolean(error));

  return (
    <View style={styles.container}>
      <Text variant="label" style={styles.label}>
        {label}
      </Text>
      <View style={styles.inputWrap}>
        {leftAccessory ? <View style={styles.accessoryLeft}>{leftAccessory}</View> : null}
        <TextInput
          style={styles.input}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          value={value}
          onChangeText={onChangeText}
          onBlur={onBlur}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          secureTextEntry={secureTextEntry}
          accessibilityLabel={accessibilityLabel ?? label}
          textContentType={textContentType}
          autoComplete={autoComplete}
        />
        {rightAccessory ? <View style={styles.accessoryRight}>{rightAccessory}</View> : null}
      </View>
      {error ? (
        <Text variant="caption" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>, hasError: boolean) =>
  StyleSheet.create({
    accessoryLeft: {
      marginRight: theme.spacing.sm,
    },
    accessoryRight: {
      marginLeft: theme.spacing.sm,
    },
    container: {
      gap: theme.spacing.xs,
    },
    error: {
      color: theme.colors.danger,
    },
    input: {
      color: theme.colors.textPrimary,
      flex: 1,
      fontSize: theme.fontSizes.md,
      paddingVertical: theme.spacing.sm,
    },
    inputWrap: {
      alignItems: 'center',
      backgroundColor: theme.colors.surfaceAlt,
      borderColor: hasError ? theme.colors.danger : theme.colors.border,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      minHeight: 52,
      paddingHorizontal: theme.spacing.md,
    },
    label: {
      color: theme.colors.textSecondary,
      letterSpacing: 0.4,
      textTransform: 'uppercase',
    },
  });
