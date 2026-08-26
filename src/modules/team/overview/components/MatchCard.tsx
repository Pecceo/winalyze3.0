// File: src/modules/team/overview/components/MatchCard.tsx
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';

import type { FixtureRow } from '../services/schemas';

function getMatchResult(match: FixtureRow, teamId: string): 'V' | 'P' | 'S' | null {
  if (match.status !== 'FT') return null;
  const isHome = match.home_team_id === Number(teamId);
  const teamScore = isHome ? match.score_home : match.score_away;
  const oppScore = isHome ? match.score_away : match.score_home;
  if (teamScore === null || teamScore === undefined || oppScore === null || oppScore === undefined)
    return null;
  if (teamScore > oppScore) return 'V';
  if (teamScore < oppScore) return 'S';
  return 'P';
}

export function MatchCard({
  match,
  teamId,
  clickable,
}: {
  match: FixtureRow;
  teamId: string;
  clickable?: boolean;
}) {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = StyleSheet.create({
    bold: { fontWeight: '700' },
    border: {
      borderBottomLeftRadius: theme.radius.md,
      borderTopLeftRadius: theme.radius.md,
      bottom: 0,
      left: 0,
      position: 'absolute',
      top: 0,
      width: 4,
    },
    card: {
      backgroundColor: theme.colors.surface,
      borderRadius: theme.radius.md,
      elevation: 2,
      marginBottom: theme.spacing.sm,
    },
    cardContent: {
      padding: theme.spacing.md,
    },
    cardInner: {
      borderRadius: theme.radius.md,
      overflow: 'hidden',
      position: 'relative',
    },
    centerCol: { alignItems: 'center', flex: 1, paddingHorizontal: theme.spacing.sm },
    date: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, fontWeight: '600' },
    headerCenter: { alignItems: 'center', marginBottom: theme.spacing.sm },
    logo: { borderRadius: 14, height: 28, marginBottom: theme.spacing.xs, width: 28 },
    score: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md, fontWeight: '700' },
    teamCol: { alignItems: 'center', flex: 2 },
    teamName: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      lineHeight: 14,
      textAlign: 'center',
    },
    teamsRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
    time: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.sm, marginTop: 2 },
    touch: { borderRadius: theme.radius.md },
    vs: { color: theme.colors.textPrimary, fontSize: theme.fontSizes.md, fontWeight: '500' },
  });
  const isHome = match.home_team_id === Number(teamId);
  const result = getMatchResult(match, teamId);
  const resultColor =
    result === 'V'
      ? theme.colors.success
      : result === 'P'
        ? theme.colors.warning
        : result === 'S'
          ? theme.colors.danger
          : theme.colors.transparent;

  const content = (
    <View style={styles.cardContent}>
      {!!result && <View style={[styles.border, { backgroundColor: resultColor }]} />}
      <View style={styles.headerCenter}>
        <Text style={styles.date}>{new Date(match.date).toLocaleDateString('it-IT')}</Text>
        <Text style={styles.time}>
          {new Date(match.date).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
      <View style={styles.teamsRow}>
        <View style={styles.teamCol}>
          <Image
            source={{ uri: match.home_team.logo }}
            style={styles.logo}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
          <Text numberOfLines={2} style={[styles.teamName, isHome && styles.bold]}>
            {match.home_team.name}
          </Text>
        </View>
        <View style={styles.centerCol}>
          {match.status === 'FT' ? (
            <Text style={styles.score}>
              {match.score_home} - {match.score_away}
            </Text>
          ) : (
            <Text style={styles.vs}>VS</Text>
          )}
        </View>
        <View style={styles.teamCol}>
          <Image
            source={{ uri: match.away_team.logo }}
            style={styles.logo}
            contentFit="contain"
            cachePolicy="memory-disk"
          />
          <Text numberOfLines={2} style={[styles.teamName, !isHome && styles.bold]}>
            {match.away_team.name}
          </Text>
        </View>
      </View>
    </View>
  );

  const inner =
    clickable && match.status === 'FT' ? (
      <TouchableRipple
        onPress={() => router.push(matchEntryHref(match.id, { status: match.status }))}
        style={styles.touch}
      >
        {content}
      </TouchableRipple>
    ) : (
      content
    );

  return (
    <Surface style={styles.card} elevation={2}>
      <View style={styles.cardInner}>{inner}</View>
    </Surface>
  );
}
