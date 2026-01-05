// File: src/modules/team/matches/components/MatchItem.tsx
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

import { COLORS, RADII, SPACING, STATUS_COLORS, TYPO } from '../constants';
import { tm } from '../i18n/register';
import type { TeamMatch } from '../types';

type MatchResult = 'W' | 'D' | 'L';
type TeamSide = TeamMatch['home_team'];

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' });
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

function ResultBorder({ result }: { result: MatchResult }) {
  const color =
    result === 'W' ? COLORS.success : result === 'D' ? COLORS.warning : COLORS.danger;
  return <View style={[styles.resultBorder, { backgroundColor: color }]} />;
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status?.toUpperCase?.() ?? '';
  const palette = STATUS_COLORS[normalized] ?? {
    text: COLORS.text,
    background: 'rgba(255,255,255,0.08)',
  };
  const label =
    normalized === 'FT'
      ? tm('status.final', 'Finale')
      : normalized === 'NS'
      ? tm('status.scheduled', 'In programma')
      : normalized === 'LIVE'
      ? tm('status.live', 'Live')
      : normalized;

  return (
    <View style={[styles.statusBadge, { backgroundColor: palette.background }]}>
      <Text style={[styles.statusText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

function TeamCell({ team, highlight }: { team: TeamSide; highlight: boolean }) {
  return (
    <View style={styles.teamCell}>
      {team.logo ? (
        <Image
          source={{ uri: team.logo }}
          style={styles.logo}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      ) : (
        <View style={styles.logoFallback}>
          <Text style={styles.logoFallbackText}>{team.name.slice(0, 1).toUpperCase()}</Text>
        </View>
      )}
      <Text numberOfLines={2} style={[styles.teamName, highlight && styles.teamNameHighlight]}>
        {team.name}
      </Text>
    </View>
  );
}

function CenterBlock({ match }: { match: TeamMatch }) {
  const centerLabel =
    match.status === 'FT'
      ? `${match.score_home ?? '-'} - ${match.score_away ?? '-'}`
      : match.status === 'LIVE'
      ? tm('status.liveShort', 'LIVE')
      : match.status === 'NS'
      ? formatTime(match.date)
      : match.status;

  return (
    <View style={styles.centerBlock}>
      <Text style={styles.centerLabel}>{centerLabel}</Text>
    </View>
  );
}

export function MatchItem({ match, teamId }: { match: TeamMatch; teamId: string }) {
  const router = useRouter();
  const result = getResult(match, teamId);
  const isHome = match.home_team_id === Number(teamId);
  const isAway = match.away_team_id === Number(teamId);
  const clickable = match.status === 'FT';

  const content = (
    <View style={styles.cardContent}>
      {result ? <ResultBorder result={result} /> : null}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.date}>{formatDate(match.date)}</Text>
          {match.round ? <Text style={styles.round}>{match.round}</Text> : null}
          {match.league?.name ? <Text style={styles.league}>{match.league.name}</Text> : null}
        </View>
        <StatusBadge status={match.status} />
      </View>

      <View style={styles.teamsRow}>
        <TeamCell team={match.home_team} highlight={isHome} />
        <CenterBlock match={match} />
        <TeamCell team={match.away_team} highlight={isAway} />
      </View>
    </View>
  );

  const inner = clickable ? (
    <TouchableRipple
      onPress={() => router.push(`/match/${match.id}`)}
      accessibilityRole="button"
      style={styles.touchable}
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    elevation: 2,
    marginBottom: SPACING.sm,
  },
  cardInner: {
    borderRadius: RADII.md,
    overflow: 'hidden',
  },
  cardContent: {
    padding: SPACING.md,
    position: 'relative',
  },
  centerBlock: { alignItems: 'center', flex: 1 },
  centerLabel: { color: COLORS.text, fontSize: TYPO.display, fontWeight: '700' },
  date: { color: COLORS.text, fontSize: TYPO.body, fontWeight: '700' },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  headerLeft: { flex: 1, marginRight: SPACING.sm },
  league: { color: COLORS.textMuted, fontSize: TYPO.small, marginTop: 2 },
  logo: { borderRadius: 14, height: 28, marginBottom: SPACING.xs, width: 28 },
  logoFallback: {
    alignItems: 'center',
    backgroundColor: COLORS.divider,
    borderRadius: 14,
    height: 28,
    justifyContent: 'center',
    marginBottom: SPACING.xs,
    width: 28,
  },
  logoFallbackText: { color: COLORS.text, fontWeight: '700' },
  resultBorder: {
    borderBottomLeftRadius: RADII.md,
    borderTopLeftRadius: RADII.md,
    bottom: 0,
    left: 0,
    position: 'absolute',
    top: 0,
    width: 4,
  },
  round: { color: COLORS.textMuted, fontSize: TYPO.small, marginTop: 2 },
  statusBadge: {
    borderRadius: RADII.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
  },
  statusText: { fontSize: TYPO.small, fontWeight: '700', letterSpacing: 0.3 },
  teamCell: { alignItems: 'center', flex: 2, paddingHorizontal: SPACING.xs },
  teamName: { color: COLORS.textMuted, fontSize: TYPO.small, lineHeight: 14, textAlign: 'center' },
  teamNameHighlight: { color: COLORS.text, fontWeight: '700' },
  teamsRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  touchable: { borderRadius: RADII.md, flex: 1 },
});
