// File: src/modules/team/overview/components/MatchCard.tsx
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

import { COLORS, RADII, SPACING, TYPO } from '../constants';
import type { FixtureRow } from '../services/schemas';

function ResultBorder({ result }: { result?: 'V' | 'P' | 'S' }) {
  const color =
    result === 'V'
      ? '#10b981'
      : result === 'P'
      ? '#f59e0b'
      : result === 'S'
      ? '#ef4444'
      : 'transparent';
  return <View style={[styles.border, { backgroundColor: color }]} />;
}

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
  const isHome = match.home_team_id === Number(teamId);
  const result = getMatchResult(match, teamId);

  const content = (
    <View style={styles.cardContent}>
      {!!result && <ResultBorder result={result} />}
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

  const inner = clickable && match.status === 'FT' ? (
    <TouchableRipple onPress={() => router.push(`/match/${match.id}`)} style={styles.touch}>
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

const styles = StyleSheet.create({
  bold: { fontWeight: '700' },
  border: {
    borderBottomLeftRadius: RADII.md,
    borderTopLeftRadius: RADII.md,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    elevation: 2,
    marginBottom: SPACING.sm,
  },
  cardInner: {
    borderRadius: RADII.md,
    overflow: 'hidden',
    position: 'relative',
  },
  cardContent: {
    padding: SPACING.md,
  },
  centerCol: { alignItems: 'center', flex: 1, paddingHorizontal: SPACING.sm },
  date: { color: COLORS.text, fontSize: TYPO.small, fontWeight: '600' },
  headerCenter: { alignItems: 'center', marginBottom: SPACING.sm },
  logo: { borderRadius: 14, height: 28, marginBottom: SPACING.xs, width: 28 },
  score: { color: COLORS.text, fontSize: TYPO.lead, fontWeight: '700' },
  teamCol: { alignItems: 'center', flex: 2 },
  teamName: { color: COLORS.text, fontSize: TYPO.small, lineHeight: 14, textAlign: 'center' },
  teamsRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  time: { color: COLORS.text, fontSize: TYPO.small, marginTop: 2 },
  touch: { borderRadius: RADII.md },
  vs: { color: COLORS.text, fontSize: TYPO.lead, fontWeight: '500' },
});
