// File: src/modules/match/completed/formations/components/SubstitutionRow.tsx
// Descrizione: Riga singola per una sostituzione mostrando in/out e badge gol

// Import librerie di base
import { Image } from 'expo-image';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { t } from '@/core/i18n';
import { useAppTheme } from '@/core/theme';
import { EventIcon } from '@/shared/components/EventIcon';

import type { PlayerEventIcon } from '../utils/formation';

// Import helper/utilità
/* eslint-disable @typescript-eslint/no-require-imports */
const IN_ICON = require('@/assets/images/in.png');
const OUT_ICON = require('@/assets/images/out.png');
/* eslint-enable @typescript-eslint/no-require-imports */

export function SubstitutionRow({
  minute,
  playerIn,
  playerOut,
  iconsIn,
}: {
  minute: string | number;
  playerIn?: { display_name?: string | null; jersey?: string | number | null } | null;
  playerOut?: { display_name?: string | null; jersey?: string | number | null } | null;
  iconsIn?: PlayerEventIcon[];
}) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        col: { alignItems: 'center', flex: 1, flexDirection: 'row' },
        content: { flex: 1 },
        iconRow: { flexDirection: 'row', gap: 6, marginLeft: theme.spacing.xs, marginTop: 1 },
        inRow: {
          alignItems: 'center',
          flexDirection: 'row',
          flex: 1,
        },
        inOutIcon: {
          height: theme.spacing.xl,
          marginRight: theme.spacing.xs,
          width: theme.spacing.xl,
        },
        minute: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
          minWidth: theme.spacing['6xl'],
        },
        name: {
          color: theme.colors.textPrimary,
          flexShrink: 1,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.sm,
        },
        nameIn: { flexShrink: 1, marginRight: theme.spacing.xs },
        nameOut: { flexShrink: 1, marginRight: theme.spacing.xs },
        overflowCount: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          marginLeft: 4,
        },
        related: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.body.fontFamily,
          fontSize: theme.fontSizes.sm,
          marginTop: 4,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: theme.spacing.sm,
        },
      }) as const,
    [theme],
  );

  const renderEventIcons = (items?: PlayerEventIcon[]) => {
    if (!items || items.length === 0) return null;
    const visible = items.slice(0, 2);
    const extra = items.length - visible.length;
    return (
      <View style={styles.iconRow}>
        {visible.map((item, index) => (
          <EventIcon key={`event-${item.typeId}-${index}`} typeId={item.typeId} size="medium" />
        ))}
        {extra > 0 ? <Text style={styles.overflowCount}>+{extra}</Text> : null}
      </View>
    );
  };
  return (
    <View style={styles.row}>
      <Text style={styles.minute}>
        {String(minute)}
        {"'"}
      </Text>
      <View style={styles.col}>
        <View style={styles.content}>
          <View style={styles.inRow}>
            <Image source={IN_ICON} style={styles.inOutIcon} />
            <Text style={[styles.name, styles.nameIn]} numberOfLines={1}>
              {playerIn?.display_name ?? t('common.unknown')}
            </Text>
            {renderEventIcons(iconsIn)}
          </View>
          <View style={styles.inRow}>
            <Image source={OUT_ICON} style={styles.inOutIcon} />
            <Text style={[styles.related, styles.nameOut]} numberOfLines={1}>
              {playerOut?.display_name ?? t('common.unknown')}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
