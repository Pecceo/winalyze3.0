// File: src/modules/homepage/account/components/ChangePasswordModal.tsx
// Descrizione: Modal per cambio password.

import { Lock, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Modal, Portal, TextInput } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { isValidNewPassword } from '@/core/auth/passwordPolicy';

import { PasswordRequirements } from '@/modules/auth/components/PasswordRequirements';

import { COPY } from '../constants';
import { useChangePassword } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function ChangePasswordModal({ visible, onClose }: Props) {
  const theme = useAppTheme();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const changePassword = useChangePassword();
  const iconSize = Math.round(theme.fontSizes.md);
  const closeIconSize = Math.round(theme.fontSizes.xl);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      errorText: TextStyle;
      form: ViewStyle;
      header: ViewStyle;
      input: ViewStyle;
      submitButton: ViewStyle;
      title: TextStyle;
    } = {
      container: { backgroundColor: theme.colors.background, flex: 1 },
      errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
      form: { padding: theme.spacing.xl },
      header: {
        backgroundColor: theme.colors.surface,
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
      input: { backgroundColor: theme.colors.surface, marginBottom: theme.spacing.lg },
      submitButton: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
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
            testID="account.changePassword.close"
          />
          <Appbar.Content title={COPY.changePasswordTitle} titleStyle={styles.title} />
        </Appbar.Header>

        <View style={styles.form} testID="account.changePassword.modal">
          {error ? (
            <Text variant="caption" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <TextInput
            mode="outlined"
            label={COPY.newPasswordPlaceholder}
            value={password}
            onChangeText={(value) => {
              setPassword(value);
              if (error) {
                setError('');
              }
            }}
            placeholder={COPY.newPasswordPlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            textColor={theme.colors.textPrimary}
            outlineColor={theme.colors.border}
            activeOutlineColor={theme.colors.accent}
            left={
              <TextInput.Icon
                icon={() => <Lock size={iconSize} color={theme.colors.textPrimary} />}
              />
            }
            secureTextEntry
            style={styles.input}
            textContentType="newPassword"
            autoComplete="password-new"
            testID="change-password-input"
          />

          <PasswordRequirements password={password} compact />

          <TextInput
            mode="outlined"
            label={COPY.confirmPasswordPlaceholder}
            value={confirmPassword}
            onChangeText={(value) => {
              setConfirmPassword(value);
              if (error) {
                setError('');
              }
            }}
            placeholder={COPY.confirmPasswordPlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            textColor={theme.colors.textPrimary}
            outlineColor={theme.colors.border}
            activeOutlineColor={theme.colors.accent}
            left={
              <TextInput.Icon
                icon={() => <Lock size={iconSize} color={theme.colors.textPrimary} />}
              />
            }
            secureTextEntry
            style={styles.input}
            textContentType="newPassword"
            autoComplete="password-new"
            testID="change-password-confirm-input"
          />

          <Button
            mode="outlined"
            onPress={async () => {
              setError('');
              if (!isValidNewPassword(password)) {
                setError(COPY.passwordPolicyMessage);
                return;
              }
              if (password !== confirmPassword) {
                setError(COPY.passwordsMismatchMessage);
                return;
              }
              try {
                await changePassword.mutateAsync(password);
                showToast(COPY.passwordChangedMessage);
                setPassword('');
                setConfirmPassword('');
                onClose();
              } catch (err) {
                const message = mapErrorToUserMessage(err);
                setError(message);
              }
            }}
            style={styles.submitButton}
            textColor={theme.colors.accent}
            disabled={changePassword.isPending}
            testID="change-password-submit"
          >
            {changePassword.isPending ? (
              <ActivityIndicator size="small" color={theme.colors.accent} />
            ) : (
              COPY.changePasswordCta
            )}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}
