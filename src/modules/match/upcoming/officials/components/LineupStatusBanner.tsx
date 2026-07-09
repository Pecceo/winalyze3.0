// File: src/modules/match/upcoming/officials/components/LineupStatusBanner.tsx
// Descrizione: Banner di stato della formazione (Ufficiale / Probabile / Stimata) con countdown.
// Utilizzo: In cima alla tab officials, sopra la lavagna.

import React, { useMemo } from 'react';
import { View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';

import { of } from '../i18n/register';
import type { LineupStatus } from '../utils/lineupStatus';

function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#')) return hex;
  const cleaned = hex.replace('#', '');
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => `${c}${c}`)
          .join('')
      : cleaned;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return hex;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function LineupStatusBanner({
  status,
  countdownLabel,
}: {
  status: LineupStatus;
  countdownLabel: string | null;
}) {
  const theme = useAppTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);

  if (status === 'none') return null;

  const color =
    status === 'official'
      ? theme.colors.accent
      : status === 'probable'
        ? theme.colors.warning
        : theme.colors.info;

  const label =
    status === 'official'
      ? of('status.official', 'Formazione ufficiale')
      : status === 'probable'
        ? of('status.probable', 'Formazione probabile')
        : of('status.estimated', 'Formazione stimata');

  const sub =
    status === 'probable' && countdownLabel
      ? `${of('status.kickoffLabel', "Calcio d'inizio tra")} ${countdownLabel}`
      : status === 'estimated'
        ? of('status.estimatedHint', 'XI stimato: infortuni e squalifiche considerati')
        : null;

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: withAlpha(color, 0.12), borderColor: withAlpha(color, 0.32) },
      ]}
      accessibilityRole="text"
      accessibilityLabel={sub ? `${label}. ${sub}` : label}
      testID="officials.status.banner"
    >
      <View style={[styles.dot, { backgroundColor: color }]} />
      <View style={styles.body}>
        <Text style={styles.label}>{label}</Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>
    </View>
  );
}

const createStyles = (theme: ReturnType<typeof useAppTheme>) =>
  ({
    banner: {
      alignItems: 'center',
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginBottom: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    body: { flex: 1 },
    dot: { borderRadius: 5, height: 10, width: 10 },
    label: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
    },
    sub: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: 1,
    },
  }) as const;
