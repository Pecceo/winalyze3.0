// File: src/modules/homepage/account/components/ProfileHeaderCard.tsx
// Descrizione: Header profilo "hero": avatar + nome + email + badge piano + riga data di nascita tappabile.

import { CalendarDays, ChevronRight, Crown } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

import { Text, useAppTheme } from '@/core/theme';

import { COPY } from '../constants';
import { withAlpha } from '../utils/color';

type Props = {
  email?: string | null;
  username?: string | null;
  planName?: string | null;
  birthDate?: string | null;
  onEditBirthDate?: () => void;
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
  planName,
  birthDate,
  onEditBirthDate,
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
      planBadge: ViewStyle;
      planText: TextStyle;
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
        backgroundColor: withAlpha(theme.colors.accent, 0.08),
        borderColor: withAlpha(theme.colors.accent, 0.22),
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
      planBadge: {
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: withAlpha(theme.colors.accent, 0.18),
        borderRadius: theme.radius.pill,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        marginTop: theme.spacing.sm,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 2,
      },
      planText: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.xs,
      },
      row: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.md },
    };

    return next;
  }, [theme]);

  return (
    <Surface style={styles.card} elevation={1}>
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
          {planName ? (
            <View style={styles.planBadge}>
              <Crown size={Math.round(theme.fontSizes.xs)} color={theme.colors.accent} />
              <Text style={styles.planText}>{planName}</Text>
            </View>
          ) : null}
        </View>
      </View>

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
