import { ExternalLink, Trash2, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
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
  const { height, width } = useWindowDimensions();
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const deleteAccount = useDeleteAccount();
  const isBusy = deleteAccount.isPending || submitting;
  const iconSize = Math.round(theme.fontSizes.md);
  const closeIconSize = Math.round(theme.fontSizes.xl);

  useEffect(() => {
    if (visible) return;
    submittingRef.current = false;
    setSubmitting(false);
    setConfirmation('');
    setError('');
  }, [visible]);

  const styles = useMemo(() => {
    const next: {
      body: TextStyle;
      buttons: ViewStyle;
      cancelButton: ViewStyle;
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
      buttons: { gap: theme.spacing.sm },
      cancelButton: { borderColor: theme.colors.border, borderRadius: theme.radius.md },
      container: {
        alignSelf: 'center',
        backgroundColor: theme.colors.background,
        borderColor: theme.colors.danger,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        maxHeight: Math.min(height - theme.spacing.xl * 2, 720),
        overflow: 'hidden',
        width: Math.min(width - theme.spacing.xl * 2, 520),
      },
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
  }, [height, theme, width]);

  const handleOpenPublicPage = async () => {
    if (isBusy) return;
    try {
      await Linking.openURL(DELETE_ACCOUNT_PAGE_URL);
    } catch {
      showToast(COPY.deleteAccountPublicPageError);
    }
  };

  const handleSubmit = async () => {
    if (isBusy || submittingRef.current) return;
    setError('');

    if (confirmation !== DELETE_ACCOUNT_CONFIRMATION_VALUE) {
      setError(COPY.deleteAccountConfirmationError);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await deleteAccount.mutateAsync(confirmation);
      setConfirmation('');
      onClose();
    } catch (err) {
      setError(mapErrorToUserMessage(err));
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={isBusy ? undefined : onClose}
        contentContainerStyle={styles.container}
      >
        <Appbar.Header style={styles.header}>
          <Appbar.Action
            icon={() => <X size={closeIconSize} color={theme.colors.textPrimary} />}
            disabled={isBusy}
            onPress={onClose}
            testID="account.delete.close"
          />
          <Appbar.Content title={COPY.deleteAccountTitle} titleStyle={styles.title} />
        </Appbar.Header>

        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            testID="account.delete.modal"
          >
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
              disabled={isBusy}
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
                <TextInput.Icon
                  icon={() => <Trash2 size={iconSize} color={theme.colors.danger} />}
                />
              }
              style={styles.input}
              testID="account.delete.confirmationInput"
            />

            <Button
              disabled={isBusy}
              mode="text"
              icon={() => <ExternalLink size={iconSize} color={theme.colors.accent} />}
              textColor={theme.colors.accent}
              style={styles.publicLinkButton}
              onPress={() => void handleOpenPublicPage()}
              testID="account.delete.publicPage"
            >
              {COPY.deleteAccountPublicPageCta}
            </Button>

            <View style={styles.buttons}>
              <Button
                mode="contained"
                buttonColor={theme.colors.danger}
                textColor={theme.colors.white}
                onPress={() => void handleSubmit()}
                style={styles.submitButton}
                disabled={confirmation !== DELETE_ACCOUNT_CONFIRMATION_VALUE || isBusy}
                testID="delete-account-submit"
              >
                {isBusy ? (
                  <ActivityIndicator size="small" color={theme.colors.white} />
                ) : (
                  COPY.deleteAccountSubmit
                )}
              </Button>
              <Button
                mode="outlined"
                disabled={isBusy}
                onPress={onClose}
                style={styles.cancelButton}
                textColor={theme.colors.textPrimary}
                testID="account.delete.cancel"
              >
                {COPY.logoutCancel}
              </Button>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </Portal>
  );
}
