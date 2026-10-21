// File: src/modules/homepage/account/components/ProfileHeaderCard.tsx
// Descrizione: Header profilo "hero": avatar + nome + email + riga data di nascita tappabile.

import { CalendarDays, ChevronRight } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';

type Props = {
  email?: string | null;
  username?: string | null;
  birthDate?: string | null;
  onEditBirthDate?: () => void;
  onEditProfile?: () => void;
};

function formatBirthDate(value?: string | null): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function ProfileHeaderCard({
  email,
  username,
  birthDate,
  onEditBirthDate,
  onEditProfile,
}: Props) {
  const theme = useAppTheme();
  const displayName = username ?? COPY.userUnknownName;
  const initial = displayName.trim().charAt(0).toUpperCase() || '?';
  const formattedBirth = formatBirthDate(birthDate);
  const iconSize = Math.round(theme.fontSizes.md);

  const styles = useMemo(() => {
    const next: {
      avatar: ViewStyle;
      avatarText: TextStyle;
      birthInfo: ViewStyle;
      birthLabel: TextStyle;
      birthRow: ViewStyle;
      birthRowContent: ViewStyle;
      birthValue: TextStyle;
      card: ViewStyle;
      email: TextStyle;
      info: ViewStyle;
      name: TextStyle;
      row: ViewStyle;
    } = {
      avatar: {
        alignItems: 'center',
        backgroundColor: theme.colors.accent,
        borderRadius: 999,
        height: theme.spacing['6xl'],
        justifyContent: 'center',
        width: theme.spacing['6xl'],
      },
      avatarText: {
        color: theme.colors.accentContrast,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xl,
      },
      birthInfo: { flex: 1 },
      birthLabel: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
      birthRow: {
        borderTopColor: theme.colors.border,
        borderTopWidth: StyleSheet.hairlineWidth,
        marginTop: theme.spacing.md,
        paddingTop: theme.spacing.md,
      },
      birthRowContent: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
      },
      birthValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginTop: 1,
      },
      card: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        borderWidth: 1,
        marginHorizontal: theme.spacing.xl,
        marginTop: theme.spacing.xl,
        padding: theme.spacing.lg,
      },
      email: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.sm, marginTop: 1 },
      info: { flex: 1, minWidth: 0 },
      name: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
      row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.md },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.card} elevation={1}>
      <TouchableRipple
        onPress={onEditProfile}
        disabled={!onEditProfile}
        accessibilityRole="button"
        accessibilityLabel={COPY.menuProfileTitle}
        testID="account.profile.open"
      >
        <View style={styles.row}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
          <View style={styles.info}>
            <Text style={styles.name} numberOfLines={1}>
              {displayName}
            </Text>
            {email ? (
              <Text style={styles.email} numberOfLines={1}>
                {email}
              </Text>
            ) : null}
          </View>
          {onEditProfile ? <ChevronRight size={iconSize} color={theme.colors.textMuted} /> : null}
        </View>
      </TouchableRipple>

      <TouchableRipple
        onPress={onEditBirthDate}
        disabled={!onEditBirthDate}
        accessibilityRole="button"
        accessibilityLabel={COPY.birthDateTitle}
        testID="account.profile.birthDate"
        style={styles.birthRow}
      >
        <View style={styles.birthRowContent}>
          <CalendarDays size={iconSize} color={theme.colors.textSecondary} />
          <View style={styles.birthInfo}>
            <Text style={styles.birthLabel}>{COPY.birthDateTitle}</Text>
            <Text style={styles.birthValue}>{formattedBirth ?? COPY.birthDateMissing}</Text>
          </View>
          <ChevronRight size={iconSize} color={theme.colors.textMuted} />
        </View>
      </TouchableRipple>
    </Surface>
  );
}
