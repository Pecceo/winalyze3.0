import { ExternalLink, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Modal, Portal, TextInput } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY, DELETE_ACCOUNT_CONFIRMATION_VALUE } from '../constants';
import { useDeleteAccount } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

const DELETE_ACCOUNT_PAGE_URL = 'https://winalyze.it/delete-account';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function DeleteAccountModal({ visible, onClose }: Props) {
  const theme = useAppTheme();
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const deleteAccount = useDeleteAccount();
  const iconSize = Math.round(theme.fontSizes.md);
  const closeIconSize = Math.round(theme.fontSizes.xl);

  useEffect(() => {
    if (visible) return;
    setConfirmation('');
    setError('');
  }, [visible]);

  const styles = useMemo(() => {
    const next: {
      body: TextStyle;
      container: ViewStyle;
      errorText: TextStyle;
      form: ViewStyle;
      header: ViewStyle;
      hint: TextStyle;
      input: ViewStyle;
      publicLinkButton: ViewStyle;
      submitButton: ViewStyle;
      title: TextStyle;
    } = {
      body: {
        color: theme.colors.textPrimary,
        lineHeight: theme.fontSizes.md * 1.5,
        marginBottom: theme.spacing.lg,
      },
      container: { backgroundColor: theme.colors.background, flex: 1 },
      errorText: { color: theme.colors.danger, marginBottom: theme.spacing.md },
      form: { padding: theme.spacing.xl },
      header: {
        backgroundColor: theme.colors.surface,
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
      hint: {
        color: theme.colors.textSecondary,
        lineHeight: theme.fontSizes.md * 1.4,
        marginBottom: theme.spacing.lg,
      },
      input: { backgroundColor: theme.colors.surface, marginBottom: theme.spacing.lg },
      publicLinkButton: {
        alignSelf: 'flex-start',
        marginBottom: theme.spacing.xl,
      },
      submitButton: {
        backgroundColor: theme.colors.danger,
        borderRadius: theme.radius.md,
      },
      title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    };

    return next;
  }, [theme]);

  const handleOpenPublicPage = async () => {
    try {
      await Linking.openURL(DELETE_ACCOUNT_PAGE_URL);
    } catch {
      showToast(COPY.deleteAccountPublicPageError);
    }
  };

  const handleSubmit = async () => {
    setError('');

    if (confirmation.trim() !== DELETE_ACCOUNT_CONFIRMATION_VALUE) {
      setError(COPY.deleteAccountConfirmationError);
      return;
    }

    try {
      await deleteAccount.mutateAsync(confirmation.trim());
      setConfirmation('');
      onClose();
    } catch (err) {
      setError(mapErrorToUserMessage((err as Error | null)?.message));
    }
  };

  return (
    <Portal>
      <Modal visible={visible} onDismiss={onClose} contentContainerStyle={styles.container}>
        <Appbar.Header style={styles.header}>
          <Appbar.Action
            icon={() => <X size={closeIconSize} color={theme.colors.textPrimary} />}
            onPress={onClose}
            testID="account.delete.close"
          />
          <Appbar.Content title={COPY.deleteAccountTitle} titleStyle={styles.title} />
        </Appbar.Header>

        <View style={styles.form} testID="account.delete.modal">
          {error ? (
            <Text variant="caption" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <Text variant="body" style={styles.body}>
            {COPY.deleteAccountBody}
          </Text>
          <Text variant="caption" style={styles.hint}>
            {COPY.deleteAccountPublicPageHint}
          </Text>

          <TextInput
            mode="outlined"
            label={COPY.deleteAccountConfirmationLabel}
            value={confirmation}
            onChangeText={setConfirmation}
            placeholder={COPY.deleteAccountConfirmationPlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            textColor={theme.colors.textPrimary}
            outlineColor={theme.colors.border}
            activeOutlineColor={theme.colors.danger}
            autoCapitalize="characters"
            autoCorrect={false}
            left={
              <TextInput.Icon icon={() => <Trash2 size={iconSize} color={theme.colors.danger} />} />
            }
            style={styles.input}
            testID="account.delete.confirmationInput"
          />

          <Button
            mode="text"
            icon={() => <ExternalLink size={iconSize} color={theme.colors.accent} />}
            textColor={theme.colors.accent}
            style={styles.publicLinkButton}
            onPress={() => void handleOpenPublicPage()}
            testID="account.delete.publicPage"
          >
            {COPY.deleteAccountPublicPageCta}
          </Button>

          <Button
            mode="contained"
            buttonColor={theme.colors.danger}
            textColor={theme.colors.white}
            onPress={() => void handleSubmit()}
            style={styles.submitButton}
            disabled={deleteAccount.isPending}
            testID="delete-account-submit"
          >
            {deleteAccount.isPending ? (
              <ActivityIndicator size="small" color={theme.colors.white} />
            ) : (
              COPY.deleteAccountSubmit
            )}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}
