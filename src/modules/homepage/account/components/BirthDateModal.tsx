import { Calendar, X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Modal, Portal, TextInput } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';
import { formatBirthDate, formatBirthDateInput, parseBirthDateInput } from '@/core/utils/birthDate';

import { COPY } from '../constants';
import { useUpdateProfile } from '../services/mutations';
import { mapErrorToUserMessage } from '../utils/mapErrorToUserMessage';
import { showToast } from '../utils/toast';

interface Props {
  visible: boolean;
  onClose: () => void;
  initialValue?: string | null;
}

export function BirthDateModal({ visible, onClose, initialValue }: Props) {
  const theme = useAppTheme();
  const [birthDate, setBirthDate] = useState('');
  const [error, setError] = useState('');
  const updateProfile = useUpdateProfile();
  const iconSize = Math.round(theme.fontSizes.md);
  const closeIconSize = Math.round(theme.fontSizes.xl);

  useEffect(() => {
    if (!visible) return;
    const formatted = formatBirthDate(initialValue) ?? '';
    setBirthDate(formatted);
    setError('');
  }, [visible, initialValue]);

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
          />
          <Appbar.Content title={COPY.birthDateTitle} titleStyle={styles.title} />
        </Appbar.Header>

        <View style={styles.form}>
          {error ? (
            <Text variant="caption" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <TextInput
            mode="outlined"
            label={COPY.birthDatePlaceholder}
            value={birthDate}
            onChangeText={(value) => setBirthDate(formatBirthDateInput(value))}
            placeholder={COPY.birthDatePlaceholder}
            placeholderTextColor={theme.colors.textSecondary}
            textColor={theme.colors.textPrimary}
            outlineColor={theme.colors.border}
            activeOutlineColor={theme.colors.accent}
            keyboardType="number-pad"
            maxLength={10}
            left={
              <TextInput.Icon
                icon={() => <Calendar size={iconSize} color={theme.colors.textPrimary} />}
              />
            }
            style={styles.input}
          />

          <Button
            mode="outlined"
            onPress={async () => {
              setError('');
              const parsed = parseBirthDateInput(birthDate);
              if (!parsed) {
                setError(COPY.birthDateInvalid);
                return;
              }
              try {
                await updateProfile.mutateAsync({ birth_date: parsed.iso });
                showToast(COPY.birthDateSaved);
                onClose();
              } catch (err) {
                const message = mapErrorToUserMessage((err as Error | null)?.message);
                setError(message);
              }
            }}
            style={styles.submitButton}
            textColor={theme.colors.accent}
            disabled={updateProfile.isPending}
          >
            {updateProfile.isPending ? (
              <ActivityIndicator size="small" color={theme.colors.accent} />
            ) : (
              COPY.birthDateCta
            )}
          </Button>
        </View>
      </Modal>
    </Portal>
  );
}
