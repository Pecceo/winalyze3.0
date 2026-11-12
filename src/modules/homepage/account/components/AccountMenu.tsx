// File: src/modules/homepage/account/components/AccountMenu.tsx
// Descrizione: Lista menu azioni account.

import * as Haptics from 'expo-haptics';
import {
  LogOut,
  SlidersHorizontal,
  ChevronRight,
  KeyRound,
  Mail,
  Trash2,
  User as UserIcon,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface } from 'react-native-paper';

import { Text } from '@/core/theme';
import { useAccountTheme as useAppTheme } from '@/modules/homepage/account/components/accountTheme';

import { COPY } from '../constants';
import { SECURITY_COPY } from '../constants/hardeningCopy';
import type { AccountMenuItem } from '../types';
import { withAlpha } from '../utils/color';

const ACCOUNT_MENU_TEST_IDS: Partial<Record<AccountMenuItem['id'], string>> = {
  'change-email': 'account.menu.change-email',
  'change-password': 'account.menu.change-password',
  'delete-account': 'account.menu.delete-account',
};

export function AccountMenu({
  items,
  leading,
}: {
  items: AccountMenuItem[];
  leading?: React.ReactNode;
}): React.JSX.Element {
  const theme = useAppTheme();
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      container: ViewStyle;
      dangerContainer: ViewStyle;
      divider: ViewStyle;
      iconChip: ViewStyle;
      infoCol: ViewStyle;
      inner: ViewStyle;
      left: ViewStyle;
      row: ViewStyle;
      dangerTitle: TextStyle;
      subtitle: TextStyle;
      title: TextStyle;
    } = {
      dangerContainer: {
        borderColor: withAlpha(theme.colors.danger, 0.4),
        backgroundColor: withAlpha(theme.colors.danger, 0.08),
      },
      container: {
        borderWidth: 1,
        borderColor: theme.colors.border,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.lg,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.sm,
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
      infoCol: { flex: 1, minWidth: 0 },
      inner: { borderRadius: theme.radius.lg, overflow: 'hidden' },
      left: {
        alignItems: 'center',
        flex: 1,
        flexDirection: 'row',
        gap: theme.spacing.md,
        minWidth: 0,
      },
      row: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingHorizontal: theme.spacing.xl,
        paddingVertical: theme.spacing.md,
      },
      subtitle: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
      title: { color: theme.colors.textPrimary },
    };

    return next;
  }, [theme]);

  return (
    <Surface
      style={[
        styles.container,
        items.length === 1 && items[0].id === 'delete-account' ? styles.dangerContainer : null,
      ]}
      elevation={1}
    >
      <View style={styles.inner}>
        {leading}
        {leading ? <View style={styles.divider} /> : null}
        {items.map((it, idx) => {
          const isDeleteAccount = it.id === 'delete-account';

          return (
            <View key={it.id}>
              <Pressable
                onPress={() => {
                  Haptics?.selectionAsync?.();
                  it.onPress();
                }}
                accessibilityRole="button"
                accessibilityLabel={it.title}
                testID={ACCOUNT_MENU_TEST_IDS[it.id] ?? `account.menu.${it.id}`}
                style={styles.row}
              >
                <View style={styles.left}>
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
                  <View style={styles.infoCol}>
                    <Text
                      variant="label"
                      style={[styles.title, isDeleteAccount ? styles.dangerTitle : null]}
                    >
                      {it.title}
                    </Text>
                    <Text variant="caption" style={styles.subtitle}>
                      {it.subtitle}
                    </Text>
                  </View>
                </View>
                <ChevronRight size={iconSize} color={theme.colors.textSecondary} />
              </Pressable>
              {idx < items.length - 1 ? <View style={styles.divider} /> : null}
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
    {
      id: 'delete-account',
      title: COPY.menuDeleteAccountTitle,
      subtitle: SECURITY_COPY.deleteShort,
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
    case 'app-settings':
      return <SlidersHorizontal size={size} color={color} style={style} />;
    case 'profile':
      return <UserIcon size={size} color={color} style={style} />;
    case 'change-password':
      return <KeyRound size={size} color={color} style={style} />;
    case 'change-email':
      return <Mail size={size} color={color} style={style} />;
    case 'logout-all':
      return <LogOut size={size} color={color} style={style} />;
    case 'delete-account':
      return <Trash2 size={size} color={color} style={style} />;
    default:
      return <ChevronRight size={size} color={color} style={style} />;
  }
}
