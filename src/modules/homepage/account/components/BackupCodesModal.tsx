// File: src/modules/homepage/account/components/BackupCodesModal.tsx
// Descrizione: Modal per codici di backup.

import { RefreshCw, X } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Appbar, Button, Divider, Modal, Portal } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';

interface Props {
  visible: boolean;
  onClose: () => void;
}

const CODES = ['1A2B-3C4D', '5E6F-7G8H', '9I0J-1K2L', '3M4N-5O6P', '7Q8R-9S0T'];

export function BackupCodesModal({ visible, onClose }: Props) {
  const theme = useAppTheme();
  const iconSize = Math.round(theme.fontSizes.md);
  const closeIconSize = Math.round(theme.fontSizes.xl);

  const styles = useMemo(() => {
    const next: {
      caption: TextStyle;
      codeChip: ViewStyle;
      codeText: TextStyle;
      container: ViewStyle;
      header: ViewStyle;
      listContent: ViewStyle;
      regenButton: ViewStyle;
      regenLabel: TextStyle;
      title: TextStyle;
    } = {
      caption: {
        color: theme.colors.textSecondary,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.md,
      },
      codeChip: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: theme.spacing.sm,
        paddingHorizontal: theme.spacing.lg,
        paddingVertical: theme.spacing.md,
      },
      codeText: { color: theme.colors.textPrimary, fontWeight: '700', letterSpacing: 1 },
      container: { backgroundColor: theme.colors.background, flex: 1 },
      header: {
        backgroundColor: theme.colors.surface,
        borderBottomColor: theme.colors.border,
        borderBottomWidth: StyleSheet.hairlineWidth,
      },
      listContent: { padding: theme.spacing.xl },
      regenButton: {
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.lg,
        borderWidth: StyleSheet.hairlineWidth,
        margin: theme.spacing.xl,
        padding: theme.spacing.lg,
      },
      regenLabel: { fontWeight: '700', textTransform: 'none' },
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
            testID="account.backupCodes.close"
          />
          <Appbar.Content title={COPY.backupCodesTitle} titleStyle={styles.title} />
        </Appbar.Header>

        <Text variant="caption" style={styles.caption}>
          {COPY.backupCodesCaption}
        </Text>

        <View style={styles.listContent} testID="account.backupCodes.modal">
          {CODES.map((code, idx) => (
            <View key={code} testID={`account.backupCodes.code.${idx}`}>
              <View style={styles.codeChip}>
                <Text variant="label" style={styles.codeText}>
                  {code}
                </Text>
              </View>
              {idx < CODES.length - 1 ? <Divider /> : null}
            </View>
          ))}
        </View>

        <Button
          mode="outlined"
          textColor={theme.colors.accent}
          icon={() => <RefreshCw size={iconSize} color={theme.colors.accent} />}
          style={styles.regenButton}
          labelStyle={styles.regenLabel}
          onPress={() => undefined}
          testID="account.backupCodes.regenerate"
        >
          {COPY.backupCodesRegenerateCta}
        </Button>
      </Modal>
    </Portal>
  );
}
