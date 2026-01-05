// File: src/modules/homepage/account/components/AccountMenu.tsx
// Descrizione: Lista menu azioni account.

import * as Haptics from 'expo-haptics';
import { ChevronRight, KeyRound, Mail, Shield, User as UserIcon } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Divider, List, Surface } from 'react-native-paper';

import { getFlag } from '@/core/flags';
import { useAppTheme } from '@/core/theme';

import { COPY } from '../constants';
import type { AccountMenuItem } from '../types';

export function AccountMenu({ items }: { items: AccountMenuItem[] }): React.JSX.Element {
  const theme = useAppTheme();
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      divider: ViewStyle;
      inner: ViewStyle;
      row: ViewStyle;
      rowIcon: ViewStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      container: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
      },
      divider: { backgroundColor: theme.colors.border, height: StyleSheet.hairlineWidth },
      inner: { borderRadius: theme.radius.lg, overflow: 'hidden' },
      row: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.lg },
      rowIcon: { marginRight: theme.spacing.md },
      subtitle: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.md },
      title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '600' },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.container} elevation={1}>
      <View style={styles.inner}>
        {items.map((it, idx) => (
          <View key={it.id}>
            <List.Item
              title={it.title}
              description={it.subtitle}
              onPress={() => {
                Haptics?.selectionAsync?.();
                it.onPress();
              }}
              accessibilityRole="button"
              accessibilityLabel={it.title}
              titleStyle={styles.title}
              descriptionStyle={styles.subtitle}
              style={styles.row}
              left={() => (
                <RowIcon
                  id={it.id}
                  color={theme.colors.textSecondary}
                  size={iconSize}
                  style={styles.rowIcon}
                />
              )}
              right={() => <ChevronRight size={iconSize} color={theme.colors.textSecondary} />}
            />
            {idx < items.length - 1 ? <Divider style={styles.divider} /> : null}
          </View>
        ))}
      </View>
    </Surface>
  );
}

export function useAccountMenuItems(params: {
  onPassword: () => void;
  onEmail: () => void;
  onBackup: () => void;
}) {
  const items: AccountMenuItem[] = [
    {
      id: 'change-password',
      title: COPY.menuChangePasswordTitle,
      subtitle: COPY.menuChangePasswordSubtitle,
      onPress: params.onPassword,
    },
    {
      id: 'change-email',
      title: COPY.menuChangeEmailTitle,
      subtitle: COPY.menuChangeEmailSubtitle,
      onPress: params.onEmail,
    },
    ...(getFlag<boolean>('feature:account_backup_codes:enabled', true)
      ? [
          {
            id: 'backup-codes',
            title: COPY.menuBackupCodesTitle,
            subtitle: COPY.menuBackupCodesSubtitle,
            onPress: params.onBackup,
          } as AccountMenuItem,
        ]
      : []),
  ];
  return items;
}

function RowIcon({
  id,
  color,
  size,
  style,
}: {
  id: AccountMenuItem['id'];
  color: string;
  size: number;
  style: ViewStyle;
}) {
  switch (id) {
    case 'profile':
      return <UserIcon size={size} color={color} style={style} />;
    case 'change-password':
      return <KeyRound size={size} color={color} style={style} />;
    case 'change-email':
      return <Mail size={size} color={color} style={style} />;
    case 'backup-codes':
      return <Shield size={size} color={color} style={style} />;
    default:
      return <ChevronRight size={size} color={color} style={style} />;
  }
}
