// File: src/modules/match/completed/ball-coordinates/components/ShotSummaryBand.tsx
// Descrizione: Sintesi tiri per squadra — Expected Goals (xG) in evidenza + tiri/in porta/gol.
// Utilizzo: Testata della tab Ball Coordinates.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { bc } from '../i18n/register';
import { formatXg, withAlpha, type TeamShotSummary } from '../utils/shots';

type Side = { name: string; summary: TeamShotSummary };

export function ShotSummaryBand({ home, away }: { home: Side; away: Side }) {
  const theme = useAppTheme();
  const homeFlex = Math.max(0.03, home.summary.xg);
  const awayFlex = Math.max(0.03, away.summary.xg);
  const awayColor = withAlpha(theme.colors.info, 0.86);

  const styles = useMemo(
    () =>
      ({
        bar: {
          borderRadius: 4,
          flexDirection: 'row',
          gap: 2,
          height: 7,
          marginBottom: theme.spacing.md,
        },
        card: {
          backgroundColor: theme.colors.transparent,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.md,
        },
        eyebrow: {
          color: theme.colors.textMuted,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.xs,
          letterSpacing: 0.6,
          marginBottom: theme.spacing.sm,
          textAlign: 'center',
          textTransform: 'uppercase',
        },
        name: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.sm,
        },
        seg: { borderRadius: 4 },
        sub: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs, marginTop: 2 },
        teamCol: { flex: 1, minWidth: 0 },
        teamRight: { alignItems: 'flex-end' },
        teamsRow: { flexDirection: 'row', gap: theme.spacing.sm },
        xgLabel: { color: theme.colors.textMuted, fontSize: theme.fontSizes.sm },
        xgRow: {
          alignItems: 'baseline',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'center',
          marginBottom: theme.spacing.sm,
        },
        xgValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes['2xl'] },
      }) as const,
    [theme],
  );

  const line = (s: TeamShotSummary) =>
    `${s.shots} ${bc('summary.shots', 'tiri')} · ${s.onTarget} ${bc('summary.onTarget', 'in porta')} · ${s.goals} ${bc('summary.goals', 'gol')}`;

  return (
    <View style={styles.card} testID="shot-summary-band">
      <Text style={styles.eyebrow}>{bc('summary.eyebrow', 'Expected Goals')}</Text>
      <View style={styles.xgRow}>
        <Text style={[styles.xgValue, { color: theme.colors.success }]}>
          {formatXg(home.summary.xg)}
        </Text>
        <Text style={styles.xgLabel}>xG</Text>
        <Text style={[styles.xgValue, { color: theme.colors.textPrimary }]}>
          {formatXg(away.summary.xg)}
        </Text>
      </View>
      <View style={styles.bar}>
        <View style={[styles.seg, { flex: homeFlex, backgroundColor: theme.colors.success }]} />
        <View style={[styles.seg, { flex: awayFlex, backgroundColor: awayColor }]} />
      </View>
      <View style={styles.teamsRow}>
        <View style={styles.teamCol}>
          <Text numberOfLines={1} style={styles.name}>
            {home.name}
          </Text>
          <Text numberOfLines={1} style={styles.sub}>
            {line(home.summary)}
          </Text>
        </View>
        <View style={[styles.teamCol, styles.teamRight]}>
          <Text numberOfLines={1} style={styles.name}>
            {away.name}
          </Text>
          <Text numberOfLines={1} style={styles.sub}>
            {line(away.summary)}
          </Text>
        </View>
      </View>
    </View>
  );
}
