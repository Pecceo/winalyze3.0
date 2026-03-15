// File: src/modules/leagues/matchday/components/MatchdayMatches.tsx
// Descrizione: Lista partite del turno (UI) per il modulo leagues/matchday.
// Responsabilità: Renderizzare l'elenco con stile allineato a homepage-today.
// Utilizzo: <MatchdayMatches matches={fixtures} onNavigate={...} />

// Import librerie di base
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilita
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';

// Import componenti/modulo
import { md } from '../i18n/register';
import {
  formatKickoffDateTimeCompact,
  formatKickoffTime,
  formatMatchdayHeader,
} from '../utils/format';

// Tipi
export interface MatchMini {
  id: string;
  date: string;
  status: string;
  score_home?: number | null | undefined;
  score_away?: number | null | undefined;
  home_team?: { id: string; name: string; logo?: string | null } | null;
  away_team?: { id: string; name: string; logo?: string | null } | null;
}

export interface MatchdayMatchesProps {
  matches: MatchMini[];
  groupByDay?: boolean;
  showDateBeforeTime?: boolean;
  onNavigate?: (matchId: string) => void;
}

const staticStyles = StyleSheet.create({
  chevron: { transform: [{ rotate: '0deg' }] },
  chevronExpanded: { transform: [{ rotate: '90deg' }] },
});

function sortMatchesByDateAsc(matches: MatchMini[]): MatchMini[] {
  return [...matches].sort((a, b) => {
    const aMs = new Date(a.date).getTime();
    const bMs = new Date(b.date).getTime();
    const aValid = Number.isFinite(aMs);
    const bValid = Number.isFinite(bMs);

    if (aValid && bValid && aMs !== bMs) return aMs - bMs;
    if (aValid && !bValid) return -1;
    if (!aValid && bValid) return 1;
    return a.id.localeCompare(b.id);
  });
}

export function MatchdayMatches({
  matches = [],
  groupByDay = true,
  showDateBeforeTime = false,
  onNavigate,
}: MatchdayMatchesProps) {
  const router = useRouter();
  const theme = useAppTheme();
  const cardRadius = theme.radius.md;
  const headerRadius = theme.radius.md;
  const iconSize = Math.round(theme.fontSizes.lg);
  const timeFontSize = Math.round((theme.fontSizes.md + theme.fontSizes.lg) / 2);
  const teamNameSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);
  const logoSize = Math.round(theme.spacing['4xl']);

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      container: ViewStyle;
      groupWrap: ViewStyle;
      headerCard: ViewStyle;
      headerIconWrap: ViewStyle;
      headerTitle: TextStyle;
      headerTouch: ViewStyle;
      headerTouchContent: ViewStyle;
      logo: ImageStyle;
      score: TextStyle;
      scoreCol: ViewStyle;
      scoreRow: ViewStyle;
      scoreSep: TextStyle;
      status: TextStyle;
      teamCol: ViewStyle;
      teamName: TextStyle;
      teamsRow: ViewStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
      time: TextStyle;
      timeCentered: TextStyle;
      timeRow: ViewStyle;
    } = {
      card: {
        backgroundColor: theme.colors.transparent,
        borderRadius: cardRadius,
        marginBottom: theme.spacing.sm,
        overflow: 'hidden',
      },
      container: { backgroundColor: theme.colors.transparent, width: '100%' },
      groupWrap: { marginBottom: theme.spacing.md },
      headerCard: {
        backgroundColor: theme.colors.transparent,
        borderRadius: headerRadius,
        marginBottom: theme.spacing.sm,
        overflow: 'hidden',
      },
      headerIconWrap: { alignItems: 'center', justifyContent: 'center' },
      headerTitle: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.round((theme.fontSizes.md + theme.fontSizes.lg) / 2),
      },
      headerTouch: { borderRadius: headerRadius, width: '100%' },
      headerTouchContent: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: theme.spacing.md,
      },
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        marginBottom: theme.spacing.sm,
        width: logoSize,
      },
      score: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: timeFontSize,
      },
      scoreCol: { alignItems: 'center', flex: 1 },
      scoreRow: { alignItems: 'center', flexDirection: 'row' },
      scoreSep: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: timeFontSize,
        marginHorizontal: theme.spacing.sm,
      },
      status: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
        marginTop: theme.spacing.xs,
      },
      teamCol: { alignItems: 'center', flex: 1 },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        textAlign: 'center',
      },
      teamsRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
      touch: { borderRadius: cardRadius },
      touchContent: {
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      time: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      timeCentered: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      timeRow: { alignItems: 'center', marginBottom: theme.spacing.xs },
    };

    return next;
  }, [cardRadius, headerRadius, logoSize, teamNameSize, theme, timeFontSize]);

  const sortedMatches = useMemo(() => sortMatchesByDateAsc(matches), [matches]);

  // Group matches by day
  const matchesByDay = useMemo(() => {
    const grouped: Record<string, MatchMini[]> = {};
    sortedMatches.forEach((m) => {
      const key = formatMatchdayHeader(m.date);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(m);
    });
    return grouped;
  }, [sortedMatches]);

  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});
  const toggleDay = (day: string) => setExpandedDays((prev) => ({ ...prev, [day]: !prev[day] }));

  const renderMatchCard = (match: MatchMini) => {
    const isFinished = match.status === 'FT';
    const isLive = match.status === 'LIVE';
    const isUpcoming = !isFinished && !isLive;
    const kickoffLabel = showDateBeforeTime
      ? formatKickoffDateTimeCompact(match.date)
      : formatKickoffTime(match.date);
    const homeName = match.home_team?.name ?? t('common.unknown', 'Sconosciuto');
    const awayName = match.away_team?.name ?? t('common.unknown', 'Sconosciuto');
    const homeLogoUri =
      match.home_team?.logo ||
      (match.home_team?.name
        ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(
            match.home_team.name,
          )}`
        : undefined);
    const awayLogoUri =
      match.away_team?.logo ||
      (match.away_team?.name
        ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(
            match.away_team.name,
          )}`
        : undefined);
    const fallbackA11y = `${md('card.accessibility', 'Partita')}: ${homeName} vs ${awayName} - ${kickoffLabel}`;

    return (
      <Surface key={match.id} style={styles.card} elevation={1}>
        <TouchableRipple
          style={styles.touch}
          onPress={() => (onNavigate ? onNavigate(match.id) : router.push(`/match/${match.id}`))}
          accessibilityRole="button"
          accessibilityLabel={fallbackA11y}
          accessibilityHint={md('card.hint', 'Apri i dettagli della partita')}
          testID={`matchday.card.${match.id}`}
        >
          <View style={styles.touchContent}>
            {!isUpcoming && (
              <View style={styles.timeRow}>
                <Text style={styles.time}>{kickoffLabel}</Text>
              </View>
            )}

            <View style={styles.teamsRow}>
              <View style={styles.teamCol}>
                <Image
                  source={homeLogoUri ?? null}
                  style={styles.logo}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  onError={() =>
                    logger.warn('MatchdayMatches.logo:error', {
                      side: 'home',
                      uri: homeLogoUri,
                      id: match.id,
                    })
                  }
                />
                <Text style={styles.teamName} numberOfLines={2}>
                  {homeName}
                </Text>
              </View>

              <View style={styles.scoreCol}>
                {isFinished ? (
                  <View style={styles.scoreRow}>
                    <Text style={styles.score}>{match.score_home ?? '-'}</Text>
                    <Text style={styles.scoreSep}>-</Text>
                    <Text style={styles.score}>{match.score_away ?? '-'}</Text>
                  </View>
                ) : isUpcoming ? (
                  <Text style={styles.timeCentered}>{kickoffLabel}</Text>
                ) : null}
                {isLive && <Text style={styles.status}>{md('status.live', 'Live')}</Text>}
              </View>

              <View style={styles.teamCol}>
                <Image
                  source={awayLogoUri ?? null}
                  style={styles.logo}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  onError={() =>
                    logger.warn('MatchdayMatches.logo:error', {
                      side: 'away',
                      uri: awayLogoUri,
                      id: match.id,
                    })
                  }
                />
                <Text style={styles.teamName} numberOfLines={2}>
                  {awayName}
                </Text>
              </View>
            </View>
          </View>
        </TouchableRipple>
      </Surface>
    );
  };

  return (
    <View style={styles.container}>
      {!groupByDay ? sortedMatches.map((match) => renderMatchCard(match)) : null}

      {Object.entries(matchesByDay).map(([day, dayMatches]) =>
        groupByDay ? (
          <View key={day} style={styles.groupWrap}>
            <Surface style={styles.headerCard} elevation={1}>
              <TouchableRipple
                onPress={() => toggleDay(day)}
                accessibilityRole="button"
                accessibilityLabel={md('day.accessibility', 'Giornata {{day}}', { day })}
                accessibilityHint={md(
                  'day.toggleHint',
                  'Tocca per espandere o comprimere le partite della giornata',
                )}
                accessibilityState={{ expanded: Boolean(expandedDays[day]) }}
                testID={`matchday.header.${day}`}
                style={styles.headerTouch}
              >
                <View style={styles.headerTouchContent}>
                  <Text style={styles.headerTitle}>{day}</Text>
                  <View style={styles.headerIconWrap}>
                    <ChevronRight
                      size={iconSize}
                      color={theme.colors.textPrimary}
                      style={
                        expandedDays[day] ? staticStyles.chevronExpanded : staticStyles.chevron
                      }
                    />
                  </View>
                </View>
              </TouchableRipple>
            </Surface>

            {expandedDays[day] ? dayMatches.map((match) => renderMatchCard(match)) : null}
          </View>
        ) : null,
      )}
    </View>
  );
}

export {};
