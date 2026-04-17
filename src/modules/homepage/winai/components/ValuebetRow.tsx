/* eslint-disable react-native/no-inline-styles, react-native/no-raw-text, react-native/no-unused-styles */
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';

import {
  formatWinAiDateTime,
  formatWinAiOdds,
  resolveWinAiFixtureLabel,
  resolveWinAiMarketLabel,
  resolveWinAiOutcomeLabel,
  resolveWinAiOutcomeTone,
  resolveWinAiSelectionLabel,
} from '../services/display';
import type { WinAiValuebetRow as WinAiValuebetRowType } from '../services/schemas';

type ValuebetRowProps = {
  row: WinAiValuebetRowType;
};

export function ValuebetRow({ row }: ValuebetRowProps): React.ReactElement {
  const theme = useAppTheme();
  const tone = resolveWinAiOutcomeTone(row.outcome);

  const badgeColor =
    tone === 'success'
      ? theme.colors.success
      : tone === 'danger'
        ? theme.colors.danger
        : tone === 'warning'
          ? theme.colors.warning
          : theme.colors.textMuted;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        badge: {
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: badgeColor,
          borderRadius: theme.borderRadii.pill,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.glassBorder,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          padding: theme.spacing.lg,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: theme.spacing.md,
        },
      }),
    [badgeColor, theme],
  );

  return (
    <View style={styles.card}>
      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
          <AppText variant="sectionTitle">{resolveWinAiFixtureLabel(row)}</AppText>
          <AppText variant="bodyMuted" style={{ marginTop: theme.spacing.xs }}>
            {resolveWinAiMarketLabel(row)} / {resolveWinAiSelectionLabel(row)}
          </AppText>
        </View>
        <View style={styles.badge}>
          <AppText variant="caption" style={{ color: theme.colors.accentContrast }}>
            {resolveWinAiOutcomeLabel(row.outcome)}
          </AppText>
        </View>
      </View>

      <View style={styles.row}>
        <View>
          <AppText variant="caption">Quota</AppText>
          <AppText variant="sectionTitle">{formatWinAiOdds(row.odd)}</AppText>
        </View>
        <View>
          <AppText variant="caption">Liga</AppText>
          <AppText variant="body">{row.leagueName ?? `League #${row.leagueId ?? '-'}`}</AppText>
        </View>
        <View>
          <AppText variant="caption">Run</AppText>
          <AppText variant="body">
            {row.calibrationRunId !== null && row.calibrationRunId !== undefined
              ? `#${row.calibrationRunId}`
              : '-'}
          </AppText>
        </View>
      </View>

      <AppText variant="caption" style={{ marginTop: theme.spacing.md }}>
        {formatWinAiDateTime(row.kickoffAt ?? row.createdAt)}
      </AppText>
    </View>
  );
}
