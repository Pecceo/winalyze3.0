import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { ArrowLeft, ChevronsDown, ChevronsUp, Home } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { IconButton, TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { STADIUM_ICON_WHITE, WHISTLE_ICON_WHITE } from '@/shared/assets/images';
import { EventIcon } from '@/shared/components/EventIcon';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { formatRoundLabel } from '@/shared/utils/roundLabels';
import { md } from '@/src/modules/leagues/matchday/i18n/register';

import { useMatchContext } from './MatchContext';
import { formatPlayerName } from './utils';

const MAX_SCORERS_VISIBLE = 3;

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getRoundValue = (round?: string | number | null): string | null => {
  if (round === null || round === undefined) return null;
  const raw = String(round).trim();
  if (!raw) return null;
  const matches = raw.match(/\d+/g);
  if (matches && matches.length) return matches[matches.length - 1];
  return raw;
};

export function MatchHeader() {
  const match = useMatchContext();
  const insets = useSafeAreaInsets();
  const theme = useAppTheme();
  const [showAllScorers, setShowAllScorers] = useState(false);
  const matchEvents = match?.matchEvents;
  const safeHomeEvents = matchEvents?.home ?? [];
  const safeAwayEvents = matchEvents?.away ?? [];
  const safeHomeShootout = match?.penaltyShootout?.home ?? [];
  const safeAwayShootout = match?.penaltyShootout?.away ?? [];
  const hasPenaltyShootout = safeHomeShootout.length > 0 || safeAwayShootout.length > 0;
  const homeShootoutGoals = safeHomeShootout.filter((attempt) => attempt.scored).length;
  const awayShootoutGoals = safeAwayShootout.filter((attempt) => attempt.scored).length;
  const visibleHomeEvents = useMemo(
    () => (showAllScorers ? safeHomeEvents : safeHomeEvents.slice(0, MAX_SCORERS_VISIBLE)),
    [safeHomeEvents, showAllScorers],
  );
  const visibleAwayEvents = useMemo(
    () => (showAllScorers ? safeAwayEvents : safeAwayEvents.slice(0, MAX_SCORERS_VISIBLE)),
    [safeAwayEvents, showAllScorers],
  );

  if (!match || !match.matchData) {
    return null;
  }

  const { matchData, isFinished } = match;
  const isSyntheticMatch = Boolean(matchData.isSynthetic);
  const matchDate = new Date(matchData.date);
  const formattedDateShort = matchDate.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const formattedTime = matchDate.toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const leagueLabel = isHiddenLeagueId(matchData.league_id)
    ? t('match.header.leagueUnknown', 'Campionato')
    : matchData.league?.name?.trim() || t('match.header.leagueUnknown', 'Campionato');
  const seasonName = matchData.league?.current_season_name?.trim();
  const seasonFallback = matchData.league?.season ?? 'N/D';
  const seasonLabel = seasonName || String(seasonFallback);
  const isDomesticCup = matchData.league?.sub_type?.trim().toLowerCase() === 'domestic_cup';
  const rawRound = isDomesticCup
    ? matchData.name_round?.trim() || matchData.round
    : getRoundValue(matchData.round);
  const roundLabel = rawRound
    ? formatRoundLabel(String(rawRound), { isDomesticCup, translate: md })
    : 'N/D';
  const showHeaderMeta = !isSyntheticMatch;
  const showInfoRow = !isSyntheticMatch;
  const headerMeta = [leagueLabel, seasonLabel].join(' | ');
  const stadiumLabel = matchData.home_team?.venue_name?.trim() || 'Stadio N/D';
  const refereeLabel = matchData.referee?.common_name?.trim() || 'N/D';
  const centerLabel = matchData.centerLabel?.trim();
  const textPrimary = theme.colors.white;
  const textSecondary = withAlpha(theme.colors.white, 0.78);
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const backgroundColors = [brandBlue, brandBlue] as [ColorValue, ColorValue];
  const logoSize = Math.round(theme.spacing['6xl']);
  const eventIconSize = Math.round(theme.spacing.lg);
  const penaltyDotSize = Math.round(theme.spacing.sm);
  const penaltyLabel = t('match.header.penaltyShootoutAbbrev', 'DCR');
  const shootoutTitle = t('match.header.penaltyShootoutTitle', 'Calci di rigore');
  const penaltyScoreLabel = `${homeShootoutGoals} - ${awayShootoutGoals} ${penaltyLabel}`;
  const hasMoreScorers =
    safeHomeEvents.length > MAX_SCORERS_VISIBLE || safeAwayEvents.length > MAX_SCORERS_VISIBLE;
  const scorerRowHeight = theme.spacing.xl + theme.spacing.xs;
  const chevronsTop = scorerRowHeight * (MAX_SCORERS_VISIBLE - 1);
  const styles = StyleSheet.create({
    awayEventRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: theme.spacing.xs,
      minHeight: theme.spacing.xl,
      width: '100%',
    },
    awayEventsWrap: {
      alignItems: 'center',
      flex: 1,
      paddingRight: 0,
    },
    centerColumn: {
      alignItems: 'center',
      flex: 0.7,
      justifyContent: 'flex-start',
      paddingTop: theme.spacing.sm,
    },
    centerColumnUpcoming: {
      flex: 0.82,
      minWidth: 120,
    },
    centerLabelText: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
    },
    chevronsRow: {
      alignItems: 'center',
      justifyContent: 'center',
      left: '50%',
      position: 'absolute',
      top: chevronsTop,
      transform: [{ translateX: -11 }],
    },
    contentSpacer: {
      height: theme.spacing.sm,
    },
    dateStack: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    dateText: {
      color: textSecondary,
      fontSize: theme.fontSizes.xs,
    },
    divider: {
      backgroundColor: withAlpha(theme.colors.white, 0.35),
      height: 1,
      marginTop: 0,
      width: '100%',
    },
    eventIconWrap: {
      alignItems: 'center',
      height: eventIconSize,
      justifyContent: 'center',
      marginRight: theme.spacing.sm,
      width: eventIconSize,
    },
    eventMinute: {
      color: textPrimary,
      flexShrink: 0,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginLeft: 2,
      minWidth: 28,
      textAlign: 'left',
    },
    eventName: {
      color: textSecondary,
      flexShrink: 1,
      fontSize: theme.fontSizes.xs,
      marginRight: theme.spacing.xs,
      textAlign: 'center',
    },
    eventRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      marginBottom: theme.spacing.xs,
      minHeight: theme.spacing.xl,
      width: '100%',
    },
    eventTextRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
    eventTextWrap: { maxWidth: '100%', minWidth: 0 },
    eventsWrap: {
      alignItems: 'center',
      flex: 1,
      paddingLeft: 0,
    },
    headerBackground: {
      paddingBottom: theme.spacing.xs,
      width: '100%',
    },
    headerBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
    },
    headerBarSubtitle: {
      color: textSecondary,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    headerBarTitle: {
      color: textPrimary,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    headerBarTitleWrap: {
      alignItems: 'center',
      flex: 1,
      minWidth: 0,
    },
    headerContainer: {
      marginBottom: 0,
    },
    iconButton: { margin: 0 },
    infoCell: {
      alignItems: 'center',
      flex: 1,
      justifyContent: 'center',
      minWidth: 0,
    },
    infoIcon: {
      height: 23,
      width: 23,
    },
    infoRow: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.xs,
      paddingHorizontal: theme.spacing.xs,
      paddingTop: theme.spacing.xs,
    },
    infoValue: {
      color: textPrimary,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
      textAlign: 'center',
    },
    logoButton: { borderRadius: theme.radius.md },
    scoreCard: {
      alignItems: 'center',
      backgroundColor: withAlpha(theme.colors.black, 0.35),
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    scoreCardColumn: {
      flexDirection: 'column',
      paddingVertical: theme.spacing.sm,
    },
    scoreCardUpcoming: {
      minWidth: 120,
      paddingHorizontal: theme.spacing.lg,
    },
    scoreDetail: {
      color: textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginTop: 2,
    },
    scoreRow: { alignItems: 'center', flexDirection: 'row' },
    scoreSeparator: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
      marginHorizontal: theme.spacing.xs,
    },
    scoreText: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
    },
    scorersRow: {
      alignItems: 'stretch',
      flexDirection: 'row',
      marginTop: theme.spacing.xs,
      paddingHorizontal: 0,
      position: 'relative',
    },
    scorersSpacer: {
      width: theme.spacing.sm,
    },
    shootoutAttempt: {
      alignItems: 'center',
      marginHorizontal: 2,
      minWidth: theme.spacing.lg,
    },
    shootoutBlock: {
      marginBottom: theme.spacing.xs,
      marginTop: theme.spacing.xs,
      paddingHorizontal: 0,
    },
    shootoutDot: {
      borderColor: withAlpha(theme.colors.white, 0.55),
      borderRadius: penaltyDotSize / 2,
      borderWidth: 1,
      height: penaltyDotSize,
      width: penaltyDotSize,
    },
    shootoutDotMissed: {
      backgroundColor: theme.colors.danger,
    },
    shootoutDotScored: {
      backgroundColor: theme.colors.success,
    },
    shootoutNumber: {
      color: textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      lineHeight: theme.fontSizes.xs + 2,
      textAlign: 'center',
    },
    shootoutSeries: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      rowGap: 2,
    },
    shootoutTeamsRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
    },
    shootoutTitle: {
      color: textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
      marginBottom: theme.spacing.xs,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    teamColumn: { alignItems: 'center', flex: 1 },
    teamLogo: {
      height: logoSize,
      width: logoSize,
    },
    teamName: {
      color: textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      marginTop: theme.spacing.xs,
      minHeight: 40,
      textAlign: 'center',
    },
    teamsRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.xs,
    },
    timeText: {
      color: textPrimary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
      marginTop: 2,
    },
  });

  return (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={backgroundColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerBackground}
      >
        <View style={[styles.headerBar, { paddingTop: theme.spacing.md + insets.top }]}>
          <IconButton
            icon={({ size, color }) => <ArrowLeft size={size} color={color} />}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.back()}
            accessibilityLabel="Indietro"
            style={styles.iconButton}
          />
          <View style={styles.headerBarTitleWrap}>
            {showHeaderMeta ? (
              <>
                <Text style={styles.headerBarTitle} numberOfLines={1}>
                  {headerMeta}
                </Text>
                <Text style={styles.headerBarSubtitle} numberOfLines={1}>
                  {roundLabel}
                </Text>
              </>
            ) : null}
          </View>
          <IconButton
            icon={({ size, color }) => <Home size={size} color={color} />}
            size={24}
            iconColor={textPrimary}
            onPress={() => router.push('/')}
            accessibilityLabel="Home"
            style={styles.iconButton}
          />
        </View>

        <View style={styles.contentSpacer} />

        <View style={styles.teamsRow}>
          <View style={styles.teamColumn}>
            <TouchableRipple
              onPress={() => router.push(`/team/${matchData.home_team_id}`)}
              style={styles.logoButton}
            >
              <Image
                source={{ uri: matchData.home_team?.logo ?? undefined }}
                style={styles.teamLogo}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={1000}
              />
            </TouchableRipple>
            <Text style={styles.teamName} numberOfLines={2}>
              {matchData.home_team?.name}
            </Text>
          </View>

          <View style={[styles.centerColumn, !isFinished && styles.centerColumnUpcoming]}>
            {isFinished ? (
              <View style={[styles.scoreCard, hasPenaltyShootout && styles.scoreCardColumn]}>
                <View style={styles.scoreRow}>
                  <Text style={styles.scoreText}>{matchData.score_home}</Text>
                  <Text style={styles.scoreSeparator}>-</Text>
                  <Text style={styles.scoreText}>{matchData.score_away}</Text>
                </View>
                {hasPenaltyShootout ? (
                  <Text style={styles.scoreDetail} numberOfLines={1}>
                    {penaltyScoreLabel}
                  </Text>
                ) : null}
              </View>
            ) : (
              <View style={[styles.scoreCard, styles.scoreCardColumn, styles.scoreCardUpcoming]}>
                {centerLabel ? (
                  <Text style={styles.centerLabelText} numberOfLines={1}>
                    {centerLabel}
                  </Text>
                ) : (
                  <View style={styles.dateStack}>
                    <Text style={styles.dateText} numberOfLines={1}>
                      {formattedDateShort}
                    </Text>
                    <Text style={styles.timeText} numberOfLines={1}>
                      {formattedTime}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View style={styles.teamColumn}>
            <TouchableRipple
              onPress={() => router.push(`/team/${matchData.away_team_id}`)}
              style={styles.logoButton}
            >
              <Image
                source={{ uri: matchData.away_team?.logo ?? undefined }}
                style={styles.teamLogo}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={1000}
              />
            </TouchableRipple>
            <Text style={styles.teamName} numberOfLines={2}>
              {matchData.away_team?.name}
            </Text>
          </View>
        </View>

        {isFinished ? (
          <View style={styles.scorersRow}>
            <View style={styles.eventsWrap}>
              {visibleHomeEvents.map((event, index) => (
                <View key={index} style={styles.eventRow}>
                  <View style={styles.eventIconWrap}>
                    <EventIcon typeId={event.type ?? 0} size="small" />
                  </View>
                  <View style={styles.eventTextWrap}>
                    <View style={styles.eventTextRow}>
                      <Text style={styles.eventName} numberOfLines={2} ellipsizeMode="tail">
                        {formatPlayerName(event.display_name || event.name)}
                      </Text>
                      <Text style={styles.eventMinute} numberOfLines={1}>
                        {event.minute}&apos;
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
            <View style={styles.scorersSpacer} />
            <View style={styles.awayEventsWrap}>
              {visibleAwayEvents.map((event, index) => (
                <View key={index} style={styles.awayEventRow}>
                  <View style={styles.eventIconWrap}>
                    <EventIcon typeId={event.type ?? 0} size="small" />
                  </View>
                  <View style={styles.eventTextWrap}>
                    <View style={styles.eventTextRow}>
                      <Text style={styles.eventName} numberOfLines={2} ellipsizeMode="tail">
                        {formatPlayerName(event.display_name || event.name)}
                      </Text>
                      <Text style={styles.eventMinute} numberOfLines={1}>
                        {event.minute}&apos;
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>
            {hasMoreScorers ? (
              <TouchableRipple
                onPress={() => setShowAllScorers((prev) => !prev)}
                style={styles.chevronsRow}
              >
                {showAllScorers ? (
                  <ChevronsUp size={22} color={textPrimary} />
                ) : (
                  <ChevronsDown size={22} color={textPrimary} />
                )}
              </TouchableRipple>
            ) : null}
          </View>
        ) : null}

        {isFinished && hasPenaltyShootout ? (
          <View style={styles.shootoutBlock}>
            <Text style={styles.shootoutTitle} numberOfLines={1}>
              {shootoutTitle}
            </Text>
            <View style={styles.shootoutTeamsRow}>
              <View style={styles.eventsWrap}>
                <View style={styles.shootoutSeries}>
                  {safeHomeShootout.map((attempt) => (
                    <View key={attempt.id} style={styles.shootoutAttempt}>
                      <Text style={styles.shootoutNumber}>{attempt.teamAttemptNumber}</Text>
                      <View
                        style={[
                          styles.shootoutDot,
                          attempt.scored ? styles.shootoutDotScored : styles.shootoutDotMissed,
                        ]}
                      />
                    </View>
                  ))}
                </View>
              </View>
              <View style={styles.scorersSpacer} />
              <View style={styles.awayEventsWrap}>
                <View style={styles.shootoutSeries}>
                  {safeAwayShootout.map((attempt) => (
                    <View key={attempt.id} style={styles.shootoutAttempt}>
                      <Text style={styles.shootoutNumber}>{attempt.teamAttemptNumber}</Text>
                      <View
                        style={[
                          styles.shootoutDot,
                          attempt.scored ? styles.shootoutDotScored : styles.shootoutDotMissed,
                        ]}
                      />
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </View>
        ) : null}

        {showInfoRow ? (
          <>
            <View style={styles.divider} />
            <View style={styles.infoRow}>
              <View style={styles.infoCell}>
                <Image source={WHISTLE_ICON_WHITE} style={styles.infoIcon} contentFit="contain" />
                <Text style={styles.infoValue} numberOfLines={1}>
                  {refereeLabel}
                </Text>
              </View>
              <View style={styles.infoCell}>
                <Image source={STADIUM_ICON_WHITE} style={styles.infoIcon} contentFit="contain" />
                <Text style={styles.infoValue} numberOfLines={1}>
                  {stadiumLabel}
                </Text>
              </View>
            </View>
          </>
        ) : null}
      </LinearGradient>
    </View>
  );
}
