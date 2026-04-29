// File: src/modules/team/matches/components/MatchItem.tsx
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';
import { AWAY_ICON_WHITE, HOME_ICON_WHITE } from '@/shared/assets/images';

import { tm } from '../i18n/register';
import type { TeamMatch } from '../types';

type MatchResult = 'W' | 'D' | 'L';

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

function getResult(match: TeamMatch, teamId: string): MatchResult | null {
  if (match.status !== 'FT') return null;
  const isHome = match.home_team_id === Number(teamId);
  const own = isHome ? match.score_home : match.score_away;
  const opp = isHome ? match.score_away : match.score_home;
  if (own === null || own === undefined || opp === null || opp === undefined) return null;
  if (own > opp) return 'W';
  if (own < opp) return 'L';
  return 'D';
}

export function MatchItem({
  match,
  teamId,
  subtitle,
}: {
  match: TeamMatch;
  teamId: string;
  subtitle?: string | null;
}) {
  const router = useRouter();
  const theme = useAppTheme();
  const result = getResult(match, teamId);
  const isHome = match.home_team_id === Number(teamId);
  const opponent = isHome ? match.away_team : match.home_team;
  const venueIcon = isHome ? HOME_ICON_WHITE : AWAY_ICON_WHITE;
  const resultColor =
    result === 'W'
      ? theme.colors.success
      : result === 'D'
        ? theme.colors.warning
        : result === 'L'
          ? theme.colors.danger
          : theme.colors.transparent;

  const scoreLabel =
    match.status === 'FT'
      ? `${match.score_home ?? '-'} - ${match.score_away ?? '-'}`
      : match.status === 'LIVE'
        ? tm('status.liveShort', 'LIVE')
        : match.status === 'NS'
          ? tm('status.scheduledShort', 'VS')
          : match.status;

  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.transparent,
      marginBottom: theme.spacing.sm,
    },
    cardContent: {
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      position: 'relative',
    },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, fontWeight: '700' },
    dateRow: { alignItems: 'center', flexDirection: 'row' },
    header: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xs,
    },
    headerLeft: { flex: 1, marginRight: theme.spacing.sm },
    headerRight: { alignItems: 'flex-end', justifyContent: 'center' },
    logo: { height: 24, marginRight: theme.spacing.sm, width: 24 },
    logoFallback: {
      alignItems: 'center',
      backgroundColor: theme.colors.border,
      height: 24,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: 24,
    },
    logoFallbackText: { color: theme.colors.textPrimary, fontWeight: '700' },
    mainRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    opponentInfo: { flex: 1 },
    opponentName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.md,
      fontWeight: '600',
    },
    opponentNameRow: { alignItems: 'center', flexDirection: 'row' },
    opponentRow: { alignItems: 'center', flexDirection: 'row', flex: 1 },
    opponentSubtitle: {
      color: theme.colors.textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    resultBorder: {
      bottom: 0,
      left: 0,
      position: 'absolute',
      top: 0,
      width: 4,
    },
    round: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    score: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.lg, fontWeight: '700' },
    scoreUpcoming: { color: theme.colors.textSecondary },
    time: { color: theme.colors.textSecondary, fontSize: theme.fontSizes.xs, marginLeft: 8 },
    touchable: { borderRadius: 0 },
    venueIcon: { height: 14, marginLeft: theme.spacing.md, width: 14 },
  });

  const content = (
    <View style={styles.cardContent}>
      {result ? <View style={[styles.resultBorder, { backgroundColor: resultColor }]} /> : null}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.dateRow}>
            <Text style={styles.date}>{formatDate(match.date)}</Text>
            <Text style={styles.time}>{formatTime(match.date)}</Text>
          </View>
        </View>
        {match.round ? (
          <View style={styles.headerRight}>
            <Text style={styles.round}>
              {tm('round.label', 'Round')} {match.round}
            </Text>
          </View>
        ) : null}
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
        <Text style={[styles.score, match.status !== 'FT' && styles.scoreUpcoming]}>
          {scoreLabel}
        </Text>
      </View>
    </View>
  );

  const inner = (
    <TouchableRipple
      onPress={() => router.push(`/match/${match.id}`)}
      accessibilityRole="button"
      accessibilityLabel={`${opponent.name} ${scoreLabel}`}
      style={styles.touchable}
      testID={`team.matches.card.${match.id}`}
    >
      {content}
    </TouchableRipple>
  );

  return <View style={styles.card}>{inner}</View>;
}
