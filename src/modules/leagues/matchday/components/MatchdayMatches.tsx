// File: src/modules/leagues/matchday/components/MatchdayMatches.tsx
// Descrizione: Lista partite del turno: gruppi giorno sempre espansi, card premium con
//   punteggio evidenziato (vincitrice accent), stato LIVE e quote 1X2 mediane sulle future.
// Responsabilità: Presentazionale puro; navigazione delegata via onNavigate.
// Utilizzo: <MatchdayMatches matches={fixtures} oddsMap={odds} onNavigate={...} />

import { useRouter } from 'expo-router';
import { Trophy } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { TouchableRipple } from 'react-native-paper';

import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { matchEntryHref } from '@/shared/navigation/detailRoutes';
import { isFinalStatus, normalizeMatchStatus } from '@/shared/utils/matchStatus';
import { isDomesticCupFinalRound } from '@/shared/utils/roundLabels';

import { md } from '../i18n/register';
import type { MatchWinnerOdds, MatchWinnerOddsMap } from '../services/fetchMatchWinnerOdds';
import {
  formatKickoffDateTimeCompact,
  formatKickoffTime,
  formatMatchdayHeader,
} from '../utils/format';

// Stati considerati "in corso" (il feed usa quasi solo NS/FT, ma gestiamo il live).
const LIVE_STATUSES = new Set(['LIVE', 'INPLAY', '1H', '2H', 'HT', 'ET', 'BT', 'PEN_LIVE']);

export function isLiveStatus(status: unknown): boolean {
  return LIVE_STATUSES.has(normalizeMatchStatus(status));
}

// Tipi
export interface MatchMini {
  id: string;
  date: string;
  status: string;
  round?: string | null;
  score_home?: number | null | undefined;
  score_away?: number | null | undefined;
  penaltyShootout?: { homeScore: number; awayScore: number } | null | undefined;
  home_team?: { id: string; name: string; logo?: string | null } | null;
  away_team?: { id: string; name: string; logo?: string | null } | null;
}

export interface MatchdayMatchesProps {
  matches: MatchMini[];
  groupByDay?: boolean;
  highlightCompletedFinalWinner?: boolean;
  showDateBeforeTime?: boolean;
  oddsMap?: MatchWinnerOddsMap;
  onNavigate?: (matchId: string, status: string) => void;
}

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

function hasShootoutScore(match: MatchMini): match is MatchMini & {
  penaltyShootout: { homeScore: number; awayScore: number };
} {
  return (
    typeof match.penaltyShootout?.homeScore === 'number' &&
    typeof match.penaltyShootout.awayScore === 'number'
  );
}

function resolveWinner(match: MatchMini): MatchMini['home_team'] | MatchMini['away_team'] | null {
  if (hasShootoutScore(match)) {
    if (match.penaltyShootout.homeScore > match.penaltyShootout.awayScore) {
      return match.home_team ?? null;
    }
    if (match.penaltyShootout.awayScore > match.penaltyShootout.homeScore) {
      return match.away_team ?? null;
    }
  }

  if (typeof match.score_home === 'number' && typeof match.score_away === 'number') {
    if (match.score_home > match.score_away) return match.home_team ?? null;
    if (match.score_away > match.score_home) return match.away_team ?? null;
  }

  return null;
}

const formatOdd = (value: number | null) => (value !== null ? value.toFixed(2) : '–');

export function MatchdayMatches({
  matches = [],
  groupByDay = true,
  highlightCompletedFinalWinner = false,
  showDateBeforeTime = false,
  oddsMap,
  onNavigate,
}: MatchdayMatchesProps) {
  const router = useRouter();
  const theme = useAppTheme();
  const logoSize = Math.round(theme.spacing['4xl']);
  const scoreFontSize = Math.round(theme.fontSizes.lg + 2);
  const teamNameSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      centerCol: ViewStyle;
      container: ViewStyle;
      dayHeader: TextStyle;
      groupWrap: ViewStyle;
      liveDot: ViewStyle;
      livePill: ViewStyle;
      livePillText: TextStyle;
      logo: ImageStyle;
      oddLabel: TextStyle;
      oddPill: ViewStyle;
      oddValue: TextStyle;
      oddsRow: ViewStyle;
      score: TextStyle;
      scoreLoser: TextStyle;
      scoreRow: ViewStyle;
      scoreSep: TextStyle;
      scoreWinner: TextStyle;
      shootoutScore: TextStyle;
      teamCol: ViewStyle;
      teamName: TextStyle;
      teamNameLoser: TextStyle;
      teamsRow: ViewStyle;
      time: TextStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
      winnerBanner: ViewStyle;
      winnerLabel: TextStyle;
      winnerLogo: ImageStyle;
      winnerTextWrap: ViewStyle;
      winnerTitle: TextStyle;
    } = {
      card: {
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.lg,
        borderWidth: 0,
        marginBottom: theme.spacing.sm,
        overflow: 'hidden',
      },
      centerCol: { alignItems: 'center', width: 96 },
      container: { backgroundColor: theme.colors.transparent, width: '100%' },
      dayHeader: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        letterSpacing: 0.5,
        marginBottom: theme.spacing.sm,
        textTransform: 'uppercase',
      },
      groupWrap: { marginBottom: theme.spacing.md },
      liveDot: {
        backgroundColor: theme.colors.danger,
        borderRadius: 3,
        height: 5,
        width: 5,
      },
      livePill: {
        alignItems: 'center',
        backgroundColor: `${theme.colors.danger}29`,
        borderRadius: theme.radius.pill,
        flexDirection: 'row',
        gap: 4,
        marginTop: 3,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      livePillText: {
        color: theme.colors.danger,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(8, theme.fontSizes.xs - 2),
        letterSpacing: 0.4,
      },
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        marginBottom: theme.spacing.xs,
        width: logoSize,
      },
      oddLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
      },
      oddPill: {
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt ?? theme.colors.background,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.md,
        borderWidth: 1,
        flex: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'center',
        paddingVertical: 5,
      },
      oddValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      oddsRow: {
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.sm,
      },
      score: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: scoreFontSize,
      },
      scoreLoser: { color: theme.colors.textSecondary },
      scoreRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
      scoreSep: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.round(theme.fontSizes.md),
      },
      scoreWinner: { color: theme.colors.accent },
      shootoutScore: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        marginTop: 2,
      },
      teamCol: { alignItems: 'center', flex: 1, minWidth: 0 },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        textAlign: 'center',
      },
      teamNameLoser: { color: theme.colors.textSecondary },
      teamsRow: { alignItems: 'center', flexDirection: 'row' },
      time: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: Math.round(theme.fontSizes.lg),
      },
      touch: { borderRadius: theme.radius.lg },
      touchContent: {
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.md,
      },
      winnerBanner: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        justifyContent: 'center',
        marginBottom: theme.spacing.lg,
        marginTop: theme.spacing.lg,
        paddingHorizontal: theme.spacing.md,
      },
      winnerLabel: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes.lg,
      },
      winnerLogo: {
        height: Math.round(theme.spacing['3xl']),
        width: Math.round(theme.spacing['3xl']),
      },
      winnerTextWrap: { alignItems: 'flex-start' },
      winnerTitle: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
        textTransform: 'uppercase',
      },
    };

    return next;
  }, [logoSize, scoreFontSize, teamNameSize, theme]);

  const sortedMatches = useMemo(() => sortMatchesByDateAsc(matches), [matches]);

  const matchesByDay = useMemo(() => {
    const grouped: Record<string, MatchMini[]> = {};
    sortedMatches.forEach((m) => {
      const key = formatMatchdayHeader(m.date);
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(m);
    });
    return grouped;
  }, [sortedMatches]);

  const renderOddsRow = (odds: MatchWinnerOdds | undefined) => {
    if (!odds) return null;
    if (odds.home === null && odds.draw === null && odds.away === null) return null;
    const entries: Array<{ key: string; label: string; value: number | null }> = [
      { key: 'home', label: '1', value: odds.home },
      { key: 'draw', label: 'X', value: odds.draw },
      { key: 'away', label: '2', value: odds.away },
    ];
    return (
      <View style={styles.oddsRow}>
        {entries.map((entry) => (
          <View key={entry.key} style={styles.oddPill}>
            <Text style={styles.oddLabel}>{entry.label}</Text>
            <Text style={styles.oddValue}>{formatOdd(entry.value)}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderMatchCard = (match: MatchMini) => {
    const isFinished = isFinalStatus(match.status);
    const isLive = isLiveStatus(match.status);
    const isUpcoming = !isFinished && !isLive;
    const penaltyShootoutLabel = t('match.header.penaltyShootoutAbbrev', 'DCR');
    const shootoutScoreLabel = hasShootoutScore(match)
      ? `${match.penaltyShootout.homeScore} - ${match.penaltyShootout.awayScore} ${penaltyShootoutLabel}`
      : null;
    const winner = resolveWinner(match);
    const shouldShowWinner =
      highlightCompletedFinalWinner &&
      isFinished &&
      isDomesticCupFinalRound(match.round) &&
      winner !== null;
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

    const hasScore = typeof match.score_home === 'number' && typeof match.score_away === 'number';
    const homeWins = hasScore && (match.score_home as number) > (match.score_away as number);
    const awayWins = hasScore && (match.score_away as number) > (match.score_home as number);
    const showScore = (isFinished || isLive) && hasScore;
    const odds = isUpcoming ? oddsMap?.[String(match.id)] : undefined;

    return (
      <React.Fragment key={match.id}>
        <View style={styles.card} testID={`matchday.cardSurface.${match.id}`}>
          <TouchableRipple
            style={styles.touch}
            onPress={() =>
              onNavigate
                ? onNavigate(match.id, match.status)
                : router.push(matchEntryHref(match.id, { status: match.status }))
            }
            accessibilityRole="button"
            accessibilityLabel={fallbackA11y}
            accessibilityHint={md('card.hint', 'Apri i dettagli della partita')}
            testID={`matchday.card.${match.id}`}
          >
            <View style={styles.touchContent}>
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
                  <Text
                    style={[styles.teamName, isFinished && awayWins ? styles.teamNameLoser : null]}
                    numberOfLines={2}
                  >
                    {homeName}
                  </Text>
                </View>

                <View style={styles.centerCol}>
                  {showScore ? (
                    <>
                      <View style={styles.scoreRow}>
                        <Text
                          style={[
                            styles.score,
                            isFinished && homeWins ? styles.scoreWinner : null,
                            isFinished && awayWins ? styles.scoreLoser : null,
                          ]}
                        >
                          {match.score_home}
                        </Text>
                        <Text style={styles.scoreSep}>–</Text>
                        <Text
                          style={[
                            styles.score,
                            isFinished && awayWins ? styles.scoreWinner : null,
                            isFinished && homeWins ? styles.scoreLoser : null,
                          ]}
                        >
                          {match.score_away}
                        </Text>
                      </View>
                      {shootoutScoreLabel ? (
                        <Text style={styles.shootoutScore} numberOfLines={1}>
                          {shootoutScoreLabel}
                        </Text>
                      ) : null}
                    </>
                  ) : isUpcoming ? (
                    <Text style={styles.time}>{kickoffLabel}</Text>
                  ) : null}

                  {isLive ? (
                    <View style={styles.livePill}>
                      <View style={styles.liveDot} />
                      <Text style={styles.livePillText}>{md('status.live', 'LIVE')}</Text>
                    </View>
                  ) : null}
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
                  <Text
                    style={[styles.teamName, isFinished && homeWins ? styles.teamNameLoser : null]}
                    numberOfLines={2}
                  >
                    {awayName}
                  </Text>
                </View>
              </View>

              {renderOddsRow(odds)}
            </View>
          </TouchableRipple>
        </View>
        {shouldShowWinner ? (
          <View style={styles.winnerBanner} testID={`matchday.finalWinner.${match.id}`}>
            <Trophy size={22} color={theme.colors.warning} />
            {winner?.logo ? (
              <Image
                source={winner.logo}
                style={styles.winnerLogo}
                contentFit="contain"
                cachePolicy="memory-disk"
              />
            ) : null}
            <View style={styles.winnerTextWrap}>
              <Text style={styles.winnerTitle}>{md('winner.title', 'Vincitrice')}</Text>
              <Text style={styles.winnerLabel} numberOfLines={1} ellipsizeMode="tail">
                {winner?.name}
              </Text>
            </View>
          </View>
        ) : null}
      </React.Fragment>
    );
  };

  if (!groupByDay) {
    return (
      <View style={styles.container}>{sortedMatches.map((match) => renderMatchCard(match))}</View>
    );
  }

  return (
    <View style={styles.container}>
      {Object.entries(matchesByDay).map(([day, dayMatches]) => (
        <View key={day} style={styles.groupWrap}>
          <Text style={styles.dayHeader} testID={`matchday.header.${day}`}>
            {day}
          </Text>
          {dayMatches.map((match) => renderMatchCard(match))}
        </View>
      ))}
    </View>
  );
}

export {};
