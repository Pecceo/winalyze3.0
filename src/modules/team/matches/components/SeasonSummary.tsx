// File: src/modules/team/matches/components/SeasonSummary.tsx
// Descrizione: Riepilogo di stagione in cima alla tab Partite: streak ultime 5 + record V/P/S + % vittorie.
// Responsabilità: Render presentazionale derivato dalle partite giocate (status FT).

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { tm } from '../i18n/register';
import type { TeamMatch } from '../types';
import { withAlpha } from '../utils/color';
import {
  getMatchResult,
  getResultColor,
  getResultLetterFallback,
  type MatchResult,
  type ResultPalette,
} from '../utils/result';

const STREAK_SIZE = 5;

export function SeasonSummary({
  matches,
  teamId,
  seasonName,
}: {
  matches: TeamMatch[];
  teamId: string;
  seasonName?: string | null;
}) {
  const theme = useAppTheme();
  const palette: ResultPalette = {
    win: theme.colors.success,
    draw: theme.colors.textMuted,
    loss: theme.colors.danger,
  };

  const playedDesc = matches
    .filter((match) => match.status === 'FT')
    .map((match) => ({ match, result: getMatchResult(match, teamId) }))
    .filter((entry): entry is { match: TeamMatch; result: MatchResult } => entry.result !== null)
    .sort((a, b) => new Date(b.match.date).getTime() - new Date(a.match.date).getTime());

  const wins = playedDesc.filter((entry) => entry.result === 'W').length;
  const draws = playedDesc.filter((entry) => entry.result === 'D').length;
  const losses = playedDesc.filter((entry) => entry.result === 'L').length;
  const total = wins + draws + losses;
  const winRate = total > 0 ? Math.round((wins / total) * 100) : null;
  const streak = playedDesc
    .slice(0, STREAK_SIZE)
    .map((entry) => ({ key: String(entry.match.id), result: entry.result }))
    .reverse();

  const title = seasonName ? `${tm('season', 'Stagione')} ${seasonName}` : tm('season', 'Stagione');

  const letterFor = (result: MatchResult) =>
    tm(
      `result.${result === 'W' ? 'win' : result === 'L' ? 'loss' : 'draw'}`,
      getResultLetterFallback(result),
    );

  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.lg,
      padding: theme.spacing.lg,
    },
    chip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 30,
      justifyContent: 'center',
      width: 30,
    },
    chipText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.sm },
    chipsRow: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.md },
    record: { flexDirection: 'row', gap: theme.spacing.lg },
    recordLabel: { color: theme.colors.textMuted, fontSize: theme.fontSizes.sm },
    recordPart: { alignItems: 'baseline', flexDirection: 'row', gap: theme.spacing.xs / 2 },
    recordRow: {
      alignItems: 'center',
      borderTopColor: theme.colors.border,
      borderTopWidth: StyleSheet.hairlineWidth,
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: theme.spacing.md,
      paddingTop: theme.spacing.md,
    },
    recordValue: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.md },
    title: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    winPill: {
      backgroundColor: theme.colors.accentSoft,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: 3,
    },
    winPillText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
    },
  });

  const records: Array<{ key: MatchResult; value: number }> = [
    { key: 'W', value: wins },
    { key: 'D', value: draws },
    { key: 'L', value: losses },
  ];

  return (
    <View style={styles.card} testID="team.matches.summary">
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      {total > 0 ? (
        <>
          <View style={styles.chipsRow}>
            {streak.map((entry) => {
              const color = getResultColor(entry.result, palette);
              return (
                <View
                  key={entry.key}
                  style={[styles.chip, { backgroundColor: withAlpha(color, 0.18) }]}
                >
                  <Text style={[styles.chipText, { color }]}>{letterFor(entry.result)}</Text>
                </View>
              );
            })}
          </View>
          <View style={styles.recordRow}>
            <View style={styles.record}>
              {records.map((item) => (
                <View key={item.key} style={styles.recordPart}>
                  <Text style={[styles.recordValue, { color: getResultColor(item.key, palette) }]}>
                    {item.value}
                  </Text>
                  <Text style={styles.recordLabel}>{letterFor(item.key)}</Text>
                </View>
              ))}
            </View>
            {winRate !== null ? (
              <View style={styles.winPill}>
                <Text style={styles.winPillText}>
                  {tm('summary.winRate', '{{value}}% vittorie', { value: winRate })}
                </Text>
              </View>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}
