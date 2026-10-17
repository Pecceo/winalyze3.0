// File: src/modules/team/statistics/components/StatsSummary.tsx
// Descrizione: Banda riepilogo in cima alla tab: possesso + tiri effettuati/subiti + tiri in porta.
// Responsabilità: Colpo d'occhio sulle metriche chiave, derivato da TeamStatsRow.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { ts } from '../i18n/register';
import type { TeamStatsRow } from '../services/schemas';
import { withAlpha } from '../utils/color';

function num(v?: number | null): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

function fmt(v?: number | null): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  return Number.isInteger(v) ? String(v) : Number(v).toFixed(1);
}

function fmtPct(v?: number | null): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '-';
  const val = v <= 1 ? v * 100 : v;
  return `${val.toFixed(1)}%`;
}

export function StatsSummary({ stats }: { stats: TeamStatsRow | null }) {
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    bigValue: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
      marginTop: 2,
    },
    card: {
      backgroundColor: theme.colors.surfaceElevated,
      borderRadius: theme.radius.md,
      flex: 1,
      padding: theme.spacing.sm,
    },
    dot: { color: theme.colors.textMuted, fontFamily: theme.fonts.bold },
    duoRow: { alignItems: 'baseline', flexDirection: 'row', gap: theme.spacing.xs, marginTop: 2 },
    eyebrow: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: Math.max(10, theme.fontSizes.xs - 1),
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    fill: { borderRadius: theme.radius.pill, height: '100%' },
    root: { flexDirection: 'row', gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
    splitTrack: {
      backgroundColor: withAlpha(theme.colors.textPrimary, 0.1),
      borderRadius: theme.radius.pill,
      flexDirection: 'row',
      height: 6,
      marginTop: theme.spacing.sm,
      overflow: 'hidden',
    },
    track: {
      backgroundColor: withAlpha(theme.colors.accent, 0.16),
      borderRadius: theme.radius.pill,
      height: 6,
      marginTop: theme.spacing.sm,
      overflow: 'hidden',
    },
    valueAgainst: {
      color: theme.colors.danger,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.md,
    },
    valueFor: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xl,
    },
  });

  if (!stats) return null;

  const possessionRaw = stats.avg_possession;
  const possessionPct = Math.max(
    0,
    Math.min(100, num(possessionRaw) <= 1 ? num(possessionRaw) * 100 : num(possessionRaw)),
  );

  const duos: Array<{
    key: string;
    label: string;
    forV?: number | null;
    againstV?: number | null;
  }> = [
    {
      key: 'shots',
      label: ts('summary.shots', 'Tiri'),
      forV: stats.avg_shots_for,
      againstV: stats.avg_shots_against,
    },
    {
      key: 'shotsOn',
      label: ts('summary.shotsOnTarget', 'In porta'),
      forV: stats.avg_shots_on_target_for,
      againstV: stats.avg_shots_on_target_against,
    },
  ];

  return (
    <View style={styles.root}>
      <View style={styles.card}>
        <Text style={styles.eyebrow}>{ts('summary.possession', 'Possesso')}</Text>
        <Text style={styles.bigValue}>{fmtPct(possessionRaw)}</Text>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { backgroundColor: theme.colors.accent, width: `${possessionPct}%` },
            ]}
          />
        </View>
      </View>
      {duos.map((duo) => {
        const total = num(duo.forV) + num(duo.againstV);
        const forPct = total > 0 ? (num(duo.forV) / total) * 100 : 0;
        const againstPct = total > 0 ? 100 - forPct : 0;
        return (
          <View key={duo.key} style={styles.card}>
            <Text style={styles.eyebrow}>{duo.label}</Text>
            <View style={styles.duoRow}>
              <Text style={styles.valueFor}>{fmt(duo.forV)}</Text>
              <Text style={styles.dot}>·</Text>
              <Text style={styles.valueAgainst}>{fmt(duo.againstV)}</Text>
            </View>
            <View style={styles.splitTrack}>
              <View
                style={[styles.fill, { backgroundColor: theme.colors.accent, width: `${forPct}%` }]}
              />
              <View
                style={[
                  styles.fill,
                  { backgroundColor: theme.colors.danger, width: `${againstPct}%` },
                ]}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}
