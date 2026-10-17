// File: src/modules/match/upcoming/headtohead/components/RepeatedScorelinesCard.tsx
// Descrizione: Pillole dei risultati che si sono ripetuti nella sfida.
// Responsabilità: Punteggio, quante volte e quando. Nessuna logica.
// Utilizzo: Renderizzata dalla sola ClassicHeadToHeadView.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';
import { withAlpha } from '@/shared/theme/color';

import { mh } from '../i18n/register';
import { formatMonthYear } from '../utils/format';
import type { RepeatedScoreline } from '../utils/summary';

export type RepeatedScorelinesCardProps = {
  /** Già ordinati dal più frequente da computeSummary. */
  entries: RepeatedScoreline[];
};

/** Oltre tre pillole diventano illeggibili su un telefono. */
const DISPLAY_CAP = 3;

export function RepeatedScorelinesCard({ entries }: RepeatedScorelinesCardProps) {
  const theme = useAppTheme();

  const styles = StyleSheet.create({
    chip: {
      borderRadius: theme.radius.pill,
      marginBottom: theme.spacing.xs,
      marginTop: 2,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    chipText: { fontSize: Math.max(10, theme.fontSizes.xs - 1) },
    dates: {
      color: theme.colors.textMuted,
      fontSize: Math.max(9, theme.fontSizes.xs - 2),
      textAlign: 'center',
    },
    pill: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      borderWidth: 1,
      flex: 1,
      padding: theme.spacing.sm,
    },
    root: { marginBottom: theme.spacing.lg },
    row: { flexDirection: 'row', gap: theme.spacing.sm },
    score: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes['2xl'] },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.semibold,
      marginBottom: theme.spacing.sm,
    },
  });

  if (entries.length === 0) return null;

  const shown = entries.slice(0, DISPLAY_CAP);
  const topCount = shown[0]?.count ?? 0;

  return (
    <View style={styles.root} testID="headtohead.scorelines">
      <Text style={styles.title}>{mh('scorelines.title', 'Risultati ripetuti')}</Text>
      <View style={styles.row}>
        {shown.map((entry) => {
          const leading = entry.count === topCount;
          const accent = leading ? theme.colors.accent : theme.colors.textSecondary;
          const timesLabel = mh('scorelines.times', '{{count}} volte', { count: entry.count });
          const formattedDates = entry.dates.map((date) => formatMonthYear(date));
          return (
            <View
              key={entry.scoreline}
              style={[
                styles.pill,
                {
                  borderColor: leading ? withAlpha(theme.colors.accent, 0.35) : theme.colors.border,
                },
              ]}
              testID={`headtohead.scoreline.${entry.scoreline}`}
              accessibilityLabel={`${entry.scoreline}, ${timesLabel}, ${formattedDates.join(', ')}`}
            >
              <Text
                style={[
                  styles.score,
                  { color: leading ? theme.colors.accent : theme.colors.textPrimary },
                ]}
              >
                {entry.scoreline}
              </Text>
              <View style={[styles.chip, { backgroundColor: withAlpha(accent, 0.18) }]}>
                <Text style={[styles.chipText, { color: accent }]}>{timesLabel}</Text>
              </View>
              <Text style={styles.dates}>{formattedDates.join('\n')}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}
