// File: src/modules/auth/components/AuthTextField.tsx
// Descrizione: Campo testo con label ed errori per Auth.

import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { AUTH_COLORS } from '../constants/visual';

export type AuthTextFieldProps = {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  error?: string | null;
  keyboardType?: 'default' | 'email-address' | 'number-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  secureTextEntry?: boolean;
  leftAccessory?: React.ReactNode;
  rightAccessory?: React.ReactNode;
  accessibilityLabel?: string;
  testID?: string;
  textContentType?: 'emailAddress' | 'password' | 'username' | 'none';
  autoComplete?: 'email' | 'password' | 'username' | 'off';
};

export function AuthTextField({
  label,
  placeholder,
  value,
  onChangeText,
  onFocus,
  onBlur,
  error,
  keyboardType = 'default',
  autoCapitalize = 'none',
  secureTextEntry,
  leftAccessory,
  rightAccessory,
  accessibilityLabel,
  testID,
  textContentType,
  autoComplete,
}: AuthTextFieldProps): React.JSX.Element {
  const theme = useAppTheme();
  const [focused, setFocused] = useState(false);
  const styles = StyleSheet.create({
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
      color: AUTH_COLORS.error,
    },
    input: {
      backgroundColor: AUTH_COLORS.transparent,
      color: AUTH_COLORS.text,
      flex: 1,
      fontSize: theme.fontSizes.md,
      paddingBottom: 8,
      paddingTop: 3,
    },
    inputWrap: {
      alignItems: 'center',
      backgroundColor: focused ? AUTH_COLORS.surfaceActive : AUTH_COLORS.surface,
      borderColor: error
        ? AUTH_COLORS.error
        : focused
          ? AUTH_COLORS.accentBright
          : AUTH_COLORS.border,
      borderRadius: 13,
      borderWidth: 1,
      flexDirection: 'row',
      minHeight: 58,
      paddingHorizontal: theme.spacing.md,
    },
    label: {
      color: focused ? AUTH_COLORS.accentBright : AUTH_COLORS.textSecondary,
      fontSize: 11,
      lineHeight: 15,
    },
    textColumn: { flex: 1, justifyContent: 'center' },
  });

  return (
    <View style={styles.container}>
      <View style={styles.inputWrap}>
        {leftAccessory ? <View style={styles.accessoryLeft}>{leftAccessory}</View> : null}
        <View style={styles.textColumn}>
          <Text variant="caption" style={styles.label}>
            {label}
          </Text>
          <TextInput
            style={styles.input}
            placeholder={placeholder}
            placeholderTextColor={AUTH_COLORS.textMuted}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => {
              setFocused(true);
              onFocus?.();
            }}
            onBlur={() => {
              setFocused(false);
              onBlur?.();
            }}
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            secureTextEntry={secureTextEntry}
            accessibilityLabel={accessibilityLabel ?? label}
            accessibilityHint={error ?? undefined}
            testID={testID}
            textContentType={textContentType}
            autoComplete={autoComplete}
          />
        </View>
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
