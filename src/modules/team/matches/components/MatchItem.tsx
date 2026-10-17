// File: src/modules/team/matches/components/MatchItem.tsx
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';
import { AWAY_ICON_WHITE, HOME_ICON_WHITE } from '@/shared/assets/images';
import { Image } from '@/shared/components/SafeImage';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import { tm } from '../i18n/register';
import type { TeamMatch } from '../types';
import { withAlpha } from '../utils/color';
import {
  getMatchResult,
  getResultColor,
  getResultLetterFallback,
  type ResultPalette,
} from '../utils/result';

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(date: string) {
  return new Date(date).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function resolveMatchItemPresentation(
  match: TeamMatch,
  teamId: string,
  theme: ReturnType<typeof useAppTheme>,
) {
  const result = getMatchResult(match, teamId);
  const isHome = match.home_team_id === Number(teamId);
  const palette: ResultPalette = {
    win: theme.colors.success,
    draw: theme.colors.textMuted,
    loss: theme.colors.danger,
  };
  const accentColor = result ? getResultColor(result, palette) : theme.colors.transparent;
  let scoreColor = theme.colors.textSecondary;
  if (result === 'W') scoreColor = theme.colors.success;
  else if (result === 'L') scoreColor = theme.colors.danger;
  else if (match.status === 'FT') scoreColor = theme.colors.textPrimary;

  let scoreLabel = tm('status.scheduledShort', 'VS');
  if (match.status === 'FT') scoreLabel = `${match.score_home ?? '-'} - ${match.score_away ?? '-'}`;
  else if (match.status === 'LIVE') scoreLabel = tm('status.liveShort', 'LIVE');

  return {
    accentColor,
    opponent: isHome ? match.away_team : match.home_team,
    result,
    scoreColor,
    scoreLabel,
    venueIcon: isHome ? HOME_ICON_WHITE : AWAY_ICON_WHITE,
  };
}

export function MatchItem({
  match,
  teamId,
  subtitle,
  isNext = false,
}: {
  match: TeamMatch;
  teamId: string;
  subtitle?: string | null;
  isNext?: boolean;
}) {
  const router = useRouter();
  const theme = useAppTheme();
  const { accentColor, opponent, result, scoreColor, scoreLabel, venueIcon } =
    resolveMatchItemPresentation(match, teamId, theme);

  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      marginBottom: theme.spacing.sm,
      overflow: 'hidden',
    },
    cardContent: {
      paddingHorizontal: theme.spacing.md,
      paddingLeft: theme.spacing.lg,
      paddingVertical: theme.spacing.sm,
      position: 'relative',
    },
    chip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 22,
      justifyContent: 'center',
      width: 22,
    },
    chipText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.xs },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, fontWeight: '700' },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    headerLeft: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      marginRight: theme.spacing.sm,
    },
    logo: { height: 26, marginRight: theme.spacing.sm, width: 26 },
    logoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.border,
      borderRadius: theme.radius.sm,
      height: 26,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: 26,
    },
    logoFallbackText: { color: theme.colors.textPrimary, fontWeight: '700' },
    mainRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    nextBadge: {
      backgroundColor: theme.colors.accent,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    nextBadgeText: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.bold,
      fontSize: Math.max(9, theme.fontSizes.xs - 1),
      letterSpacing: 0.4,
    },
    opponentInfo: { flex: 1 },
    opponentName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
      fontWeight: '600',
    },
    opponentNameRow: { alignItems: 'center', flexDirection: 'row' },
    opponentRow: { alignItems: 'center', flexDirection: 'row', flex: 1 },
    opponentSubtitle: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs, marginTop: 2 },
    resultBorder: { borderRadius: 3, bottom: 0, left: 0, position: 'absolute', top: 0, width: 3 },
    round: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    score: { fontSize: theme.fontSizes.lg, fontWeight: '700' },
    time: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs },
    touchable: { borderRadius: theme.radius.md },
    venueIcon: { height: 14, marginLeft: theme.spacing.md, width: 14 },
  });

  const headerRight = isNext ? (
    <View style={styles.nextBadge}>
      <Text style={styles.nextBadgeText}>{tm('status.next', 'Prossima').toUpperCase()}</Text>
    </View>
  ) : result ? (
    <View style={[styles.chip, { backgroundColor: withAlpha(accentColor, 0.18) }]}>
      <Text style={[styles.chipText, { color: accentColor }]}>
        {tm(
          `result.${result === 'W' ? 'win' : result === 'L' ? 'loss' : 'draw'}`,
          getResultLetterFallback(result),
        )}
      </Text>
    </View>
  ) : null;

  const content = (
    <View style={styles.cardContent}>
      {result ? <View style={[styles.resultBorder, { backgroundColor: accentColor }]} /> : null}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.date}>{formatDate(match.date)}</Text>
          <Text style={styles.time}>{formatTime(match.date)}</Text>
          {match.round ? (
            <Text style={styles.round} numberOfLines={1}>
              {`${tm('round.label', 'Round')} ${match.round}`}
            </Text>
          ) : null}
        </View>
        {headerRight}
      </View>

      <View style={styles.mainRow}>
        <View style={styles.opponentRow}>
          {opponent.logo ? (
            <Image
              source={{ uri: opponent.logo }}
              style={styles.logo}
              contentFit="contain"
              cachePolicy="memory-disk"
            />
          ) : (
            <View style={styles.logoFallback}>
              <Text style={styles.logoFallbackText}>{opponent.name.slice(0, 1).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.opponentInfo}>
            <View style={styles.opponentNameRow}>
              <Text numberOfLines={1} style={styles.opponentName}>
                {opponent.name}
              </Text>
              <Image source={venueIcon} style={styles.venueIcon} contentFit="contain" />
            </View>
            {subtitle ? (
              <Text numberOfLines={1} style={styles.opponentSubtitle}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        <Text style={[styles.score, { color: scoreColor }]}>{scoreLabel}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.card}>
      <TouchableRipple
        onPress={() => router.push(matchEntryHref(match.id, { status: match.status }))}
        accessibilityRole="button"
        accessibilityLabel={`${opponent.name} ${scoreLabel}`}
        style={styles.touchable}
        testID={`team.matches.card.${match.id}`}
      >
        {content}
      </TouchableRipple>
    </View>
  );
}
