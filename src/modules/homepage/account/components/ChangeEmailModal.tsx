// File: src/modules/homepage/account/components/ChangeEmailModal.tsx
// Descrizione: Modal per cambio email.

import { Mail, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Modal, Portal, TextInput } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';
import { useChangeEmail } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function ChangeEmailModal({ visible, onClose }: Props) {
  const theme = useAppTheme();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const changeEmail = useChangeEmail();
  const iconSize = Math.round(theme.fontSizes.md);
  const closeIconSize = Math.round(theme.fontSizes.xl);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      errorText: TextStyle;
      form: ViewStyle;
      header: ViewStyle;
      headerContent: ViewStyle;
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
      headerContent: { padding: theme.spacing.xl },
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
            testID="account.changeEmail.close"
          />
          <Appbar.Content title={COPY.changeEmailTitle} titleStyle={styles.title} />
        </Appbar.Header>

        <View style={styles.form} testID="account.changeEmail.modal">
          {error ? (
            <Text variant="caption" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <TextInput
            mode="outlined"
            label={COPY.newEmailPlaceholder}
            value={email}
            onChangeText={(value) => {
              setEmail(value);
              if (error) {
                setError('');
              }
            }}
            placeholder={COPY.newEmailPlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            textColor={theme.colors.textPrimary}
            outlineColor={theme.colors.border}
            activeOutlineColor={theme.colors.accent}
            left={
              <TextInput.Icon
                icon={() => <Mail size={iconSize} color={theme.colors.textPrimary} />}
              />
            }
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            testID="change-email-input"
          />

          <Button
            mode="outlined"
            onPress={async () => {
              setError('');
              try {
                await changeEmail.mutateAsync(email);
                showToast(COPY.emailVerifyMessage);
                setEmail('');
                onClose();
              } catch (err) {
                const message = mapErrorToUserMessage(err);
                setError(message);
              }
            }}
            style={styles.submitButton}
            textColor={theme.colors.accent}
            disabled={changeEmail.isPending}
            testID="change-email-submit"
          >
            {changeEmail.isPending ? (
              <ActivityIndicator size="small" color={theme.colors.accent} />
            ) : (
              COPY.changeEmailCta
            )}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}
