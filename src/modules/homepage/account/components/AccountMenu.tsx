// File: src/modules/homepage/account/components/AccountMenu.tsx
// Descrizione: Lista menu azioni account.

import * as Haptics from 'expo-haptics';
import {
  ChevronRight,
  KeyRound,
  Mail,
  Shield,
  Trash2,
  User as UserIcon,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Divider, List, Surface } from 'react-native-paper';

import { getFlag } from '@/core/flags';
import { useAppTheme } from '@/core/theme';

import { COPY } from '../constants';
import type { AccountMenuItem } from '../types';
import { withAlpha } from '../utils/color';

const ACCOUNT_MENU_TEST_IDS: Partial<Record<AccountMenuItem['id'], string>> = {
  'backup-codes': 'account.menu.backup-codes',
  'change-email': 'account.menu.change-email',
  'change-password': 'account.menu.change-password',
  'delete-account': 'account.menu.delete-account',
};

export function AccountMenu({ items }: { items: AccountMenuItem[] }): React.JSX.Element {
  const theme = useAppTheme();
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      divider: ViewStyle;
      iconChip: ViewStyle;
      inner: ViewStyle;
      row: ViewStyle;
      dangerTitle: TextStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      container: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
      },
      dangerTitle: { color: theme.colors.danger },
      divider: { backgroundColor: theme.colors.border, height: StyleSheet.hairlineWidth },
      iconChip: {
        alignItems: 'center',
        borderRadius: theme.radius.md,
        height: theme.spacing['3xl'],
        justifyContent: 'center',
        marginRight: theme.spacing.md,
        width: theme.spacing['3xl'],
      },
      inner: { borderRadius: theme.radius.lg, overflow: 'hidden' },
      row: { paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.lg },
      subtitle: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.md },
      title: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '600' },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.container} elevation={1}>
      <View style={styles.inner}>
        {items.map((it, idx) => {
          const isDeleteAccount = it.id === 'delete-account';

          return (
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
                testID={ACCOUNT_MENU_TEST_IDS[it.id] ?? `account.menu.${it.id}`}
                titleStyle={[styles.title, isDeleteAccount ? styles.dangerTitle : null]}
                descriptionStyle={styles.subtitle}
                style={styles.row}
                left={() => (
                  <View
                    style={[
                      styles.iconChip,
                      {
                        backgroundColor: withAlpha(
                          isDeleteAccount ? theme.colors.danger : theme.colors.textSecondary,
                          0.14,
                        ),
                      },
                    ]}
                  >
                    <RowIcon
                      id={it.id}
                      color={isDeleteAccount ? theme.colors.danger : theme.colors.textSecondary}
                      size={iconSize}
                    />
                  </View>
                )}
                right={() => <ChevronRight size={iconSize} color={theme.colors.textSecondary} />}
              />
              {idx < items.length - 1 ? <Divider style={styles.divider} /> : null}
            </View>
          );
        })}
      </View>
    </Surface>
  );
}

export function useAccountMenuItems(params: {
  onPassword: () => void;
  onEmail: () => void;
  onBackup: () => void;
  onDelete: () => void;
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
    ...(getFlag<boolean>('feature:account_backup_codes:enabled', false)
      ? [
          {
            id: 'backup-codes',
            title: COPY.menuBackupCodesTitle,
            subtitle: COPY.menuBackupCodesSubtitle,
            onPress: params.onBackup,
          } as AccountMenuItem,
        ]
      : []),
    {
      id: 'delete-account',
      title: COPY.menuDeleteAccountTitle,
      subtitle: COPY.menuDeleteAccountSubtitle,
      onPress: params.onDelete,
    },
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
  style?: ViewStyle;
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
    case 'delete-account':
      return <Trash2 size={size} color={color} style={style} />;
    default:
      return <ChevronRight size={size} color={color} style={style} />;
  }
}
