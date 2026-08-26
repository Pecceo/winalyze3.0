import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ChevronsDown, ChevronsUp, Home } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { IconButton, TouchableRipple } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/core/i18n';
import { Text, useAppTheme } from '@/core/theme';
import { STADIUM_ICON_WHITE, WHISTLE_ICON_WHITE } from '@/shared/assets/images';
import { EventIcon } from '@/shared/components/EventIcon';
import { Image } from '@/shared/components/SafeImage';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { formatRoundLabel } from '@/shared/utils/roundLabels';
import { markWinAiValuebetsReturn } from '@/src/modules/homepage/winai/services/navigationState';
import { md } from '@/src/modules/leagues/matchday/i18n/register';

import { useMatchContext } from './MatchContext';
import { formatPlayerName } from './utils';

const MAX_SCORERS_VISIBLE = 3;
const WINAI_VALUEBETS_RETURN = 'winai-valuebets';

type MatchHeaderRouteParams = {
  returnTo?: string | string[];
};

const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Scurisce un hex verso il nero (per la profondità del gradiente hero).
const shade = (hex: string, amount: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(parseInt(m[1], 16) * (1 - amount));
  const g = clamp(parseInt(m[2], 16) * (1 - amount));
  const b = clamp(parseInt(m[3], 16) * (1 - amount));
  return `rgb(${r}, ${g}, ${b})`;
};

const capitalize = (value: string): string =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : value;

const getRoundValue = (round?: string | number | null): string | null => {
  if (round === null || round === undefined) return null;
  const raw = String(round).trim();
  if (!raw) return null;
  const matches = raw.match(/\d+/g);
  if (matches && matches.length) return matches[matches.length - 1];
  return raw;
};

const cleanStadiumLabel = (value?: string | null): string | null => {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/^\s*stadio\b[:\-\s]*/i, '')
    .replace(/[\s:,-]*\bstadio\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned || null;
};

export function MatchHeader() {
  const match = useMatchContext();
  const params = useLocalSearchParams<MatchHeaderRouteParams>();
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
  const weekdayLabel = capitalize(
    matchDate.toLocaleDateString('it-IT', { weekday: 'short' }).replace(/\./g, ''),
  );
  const dayMonthLabel = matchDate.toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
  });
  const dateAccessibilityLabel = `${weekdayLabel} ${dayMonthLabel}`;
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
  const stadiumLabel = cleanStadiumLabel(matchData.home_team?.venue_name) || 'N/D';
  const refereeLabel = matchData.referee?.common_name?.trim() || 'N/D';
  const rawCenterLabel = matchData.centerLabel?.trim();
  const centerLabel = rawCenterLabel && !/^finale$/i.test(rawCenterLabel) ? rawCenterLabel : null;

  const white = theme.colors.white;
  const textPrimary = white;
  const textSecondary = withAlpha(white, 0.72);
  const textMuted = withAlpha(white, 0.5);
  const brandBlue = theme.colors.matchBrand ?? theme.colors.info;
  const backgroundColors = [brandBlue, shade(brandBlue, 0.4)] as [ColorValue, ColorValue];

  const logoTileSize = Math.round(theme.spacing['6xl'] * 1.3);
  const logoImageSize = logoTileSize - theme.spacing.sm * 2;
  const centerColWidth = Math.max(
    logoTileSize,
    theme.spacing['9xl'] ?? theme.spacing['8xl'] ?? logoTileSize,
  );
  const dateFontSize = theme.fontSizes.md ?? theme.fontSizes.sm;
  const scoreFontSize = theme.fontSizes.display;
  const scoreLineHeight = Math.round(scoreFontSize * 1.14);
  const scoreDashWidth = Math.round(scoreFontSize * 0.34);
  const penaltyDotSize = Math.round(theme.spacing.sm);
  const penaltyLabel = t('match.header.penaltyShootoutAbbrev', 'DCR');
  const shootoutTitle = t('match.header.penaltyShootoutTitle', 'Calci di rigore');
  const penaltyScoreLabel = `${homeShootoutGoals} - ${awayShootoutGoals} ${penaltyLabel}`;
  const hasScorers = safeHomeEvents.length > 0 || safeAwayEvents.length > 0;
  const hasMoreScorers =
    safeHomeEvents.length > MAX_SCORERS_VISIBLE || safeAwayEvents.length > MAX_SCORERS_VISIBLE;
  const returnTo = Array.isArray(params.returnTo) ? params.returnTo[0] : params.returnTo;
  const handleBackPress = () => {
    if (returnTo === WINAI_VALUEBETS_RETURN) {
      markWinAiValuebetsReturn();
      router.replace({ pathname: '/homepage/winai', params: { view: 'valuebets' } });
      return;
    }

    router.back();
  };

  const styles = StyleSheet.create({
    awayEventRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-end',
      minHeight: theme.spacing.xl,
    },
    awayScorers: { alignItems: 'flex-end', flex: 1, gap: theme.spacing.xs, minWidth: 0 },
    centerCol: {
      alignItems: 'center',
      flexShrink: 0,
      justifyContent: 'center',
      minHeight: logoTileSize,
      paddingHorizontal: theme.spacing.xs,
      width: centerColWidth,
    },
    centerLabel: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes['2xl'],
      marginTop: theme.spacing.sm,
    },
    dateBig: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: dateFontSize,
      includeFontPadding: false,
      lineHeight: Math.round(dateFontSize * 1.12),
      textAlign: 'center',
      width: '100%',
    },
    dcr: {
      color: textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.xs,
      marginTop: theme.spacing.xs,
    },
    divider: {
      backgroundColor: withAlpha(white, 0.14),
      height: StyleSheet.hairlineWidth,
      marginBottom: theme.spacing.sm,
      marginTop: theme.spacing.sm,
    },
    eventIconWrap: {
      alignItems: 'center',
      height: theme.spacing.lg,
      justifyContent: 'center',
      width: theme.spacing.lg,
    },
    eventMinute: {
      color: textPrimary,
      flexShrink: 0,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.xs,
    },
    eventName: {
      color: textSecondary,
      flexShrink: 1,
      fontSize: theme.fontSizes.xs,
    },
    expandButton: {
      alignItems: 'center',
      alignSelf: 'center',
      borderRadius: theme.radius.pill,
      marginTop: theme.spacing.xs,
      padding: theme.spacing.xs,
    },
    headerBackground: {
      paddingBottom: theme.spacing.md,
      width: '100%',
    },
    headerBar: {
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    headerContainer: { marginBottom: 0 },
    homeEventRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'flex-start',
      minHeight: theme.spacing.xl,
    },
    homeScorers: { alignItems: 'flex-start', flex: 1, gap: theme.spacing.xs, minWidth: 0 },
    iconButton: { margin: 0 },
    infoChip: {
      alignItems: 'center',
      backgroundColor: withAlpha(white, 0.08),
      borderRadius: theme.radius.md,
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.xs,
      justifyContent: 'center',
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 7,
    },
    infoIcon: { height: 16, width: 16 },
    infoRow: {
      flexDirection: 'row',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    infoText: { color: textPrimary, flexShrink: 1, fontSize: theme.fontSizes.xs },
    logoImage: { height: logoImageSize, width: logoImageSize },
    logoTile: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      height: logoTileSize,
      justifyContent: 'center',
      padding: theme.spacing.sm,
      width: logoTileSize,
    },
    metaSubtitle: {
      color: textMuted,
      fontSize: theme.fontSizes.xs,
      marginTop: 1,
      textAlign: 'center',
    },
    metaTitle: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      textAlign: 'center',
    },
    metaWrap: { alignItems: 'center', flex: 1, minWidth: 0 },
    score: {
      color: textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: scoreFontSize,
      includeFontPadding: false,
      lineHeight: scoreLineHeight,
      textAlignVertical: 'center',
    },
    scoreRow: {
      alignItems: 'center',
      flexDirection: 'row',
      gap: theme.spacing.sm,
      minHeight: scoreLineHeight,
    },
    scoreSep: {
      backgroundColor: textMuted,
      borderRadius: 999,
      height: 2,
      width: scoreDashWidth,
    },
    scorersBlock: {
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    scorersRow: { flexDirection: 'row', gap: theme.spacing.md },
    shootoutAttempt: {
      alignItems: 'center',
      gap: 2,
      marginHorizontal: 2,
      minWidth: theme.spacing.lg,
    },
    shootoutAway: { alignItems: 'flex-end', flex: 1 },
    shootoutBlock: {
      marginTop: theme.spacing.sm,
      paddingHorizontal: theme.spacing.sm,
    },
    shootoutDot: {
      borderColor: withAlpha(white, 0.55),
      borderRadius: penaltyDotSize / 2,
      borderWidth: 1,
      height: penaltyDotSize,
      width: penaltyDotSize,
    },
    shootoutDotMissed: { backgroundColor: theme.colors.danger },
    shootoutDotScored: { backgroundColor: theme.colors.success },
    shootoutHome: { alignItems: 'flex-start', flex: 1 },
    shootoutNumber: {
      color: textSecondary,
      fontSize: theme.fontSizes.xs,
      lineHeight: theme.fontSizes.xs + 2,
      textAlign: 'center',
    },
    shootoutRow: { flexDirection: 'row', gap: theme.spacing.md, marginTop: theme.spacing.xs },
    shootoutSeries: {
      alignItems: 'center',
      flexDirection: 'row',
      flexWrap: 'wrap',
      rowGap: 2,
    },
    shootoutTitle: {
      color: textMuted,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.4,
      textAlign: 'center',
      textTransform: 'uppercase',
    },
    teamColumn: { alignItems: 'center', flex: 1, gap: theme.spacing.sm, minWidth: 0 },
    teamName: {
      color: textPrimary,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.sm,
      minHeight: 34,
      textAlign: 'center',
    },
    teamsRow: {
      alignItems: 'flex-start',
      flexDirection: 'row',
      marginTop: theme.spacing.md,
      paddingHorizontal: theme.spacing.sm,
    },
    timeBig: {
      color: textSecondary,
      fontFamily: theme.fonts.medium,
      fontSize: theme.fontSizes.sm,
      includeFontPadding: false,
      lineHeight: Math.round(theme.fontSizes.sm * 1.14),
      marginTop: 2,
      textAlign: 'center',
    },
  });

  return (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={backgroundColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.headerBackground}
      >
        <View style={[styles.headerBar, { paddingTop: theme.spacing.md + insets.top }]}>
          <IconButton
            icon={({ size, color }) => <ArrowLeft size={size} color={color} />}
            size={24}
            iconColor={textPrimary}
            onPress={handleBackPress}
            accessibilityLabel="Indietro"
            style={styles.iconButton}
          />
          <View style={styles.metaWrap}>
            {showHeaderMeta ? (
              <>
                <Text style={styles.metaTitle} numberOfLines={1}>
                  {headerMeta}
                </Text>
                <Text style={styles.metaSubtitle} numberOfLines={1}>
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

        <View style={styles.teamsRow}>
          <View style={styles.teamColumn}>
            <TouchableRipple
              onPress={() => router.push(`/team/${matchData.home_team_id}`)}
              style={styles.logoTile}
              borderless={false}
            >
              <Image
                source={{ uri: matchData.home_team?.logo ?? undefined }}
                style={styles.logoImage}
                contentFit="contain"
                cachePolicy="memory-disk"
                transition={1000}
              />
            </TouchableRipple>
            <Text style={styles.teamName} numberOfLines={2}>
              {matchData.home_team?.name}
            </Text>
          </View>

          <View style={styles.centerCol}>
            {centerLabel ? (
              <Text style={styles.centerLabel} numberOfLines={1}>
                {centerLabel}
              </Text>
            ) : isFinished ? (
              <>
                <View style={styles.scoreRow}>
                  <Text style={styles.score}>{matchData.score_home}</Text>
                  <View style={styles.scoreSep} />
                  <Text style={styles.score}>{matchData.score_away}</Text>
                </View>
                {hasPenaltyShootout ? (
                  <Text style={styles.dcr} numberOfLines={1}>
                    {penaltyScoreLabel}
                  </Text>
                ) : null}
              </>
            ) : (
              <>
                <Text
                  style={styles.dateBig}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                  accessibilityLabel={dateAccessibilityLabel}
                >
                  {dayMonthLabel}
                </Text>
                <Text
                  style={styles.timeBig}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {formattedTime}
                </Text>
              </>
            )}
          </View>

          <View style={styles.teamColumn}>
            <TouchableRipple
              onPress={() => router.push(`/team/${matchData.away_team_id}`)}
              style={styles.logoTile}
              borderless={false}
            >
              <Image
                source={{ uri: matchData.away_team?.logo ?? undefined }}
                style={styles.logoImage}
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

        {isFinished && hasScorers ? (
          <View style={styles.scorersBlock}>
            <View style={styles.scorersRow}>
              <View style={styles.homeScorers}>
                {visibleHomeEvents.map((event, index) => (
                  <View key={index} style={styles.homeEventRow}>
                    <View style={styles.eventIconWrap}>
                      <EventIcon typeId={event.type ?? 0} size="small" />
                    </View>
                    <Text style={styles.eventName} numberOfLines={1} ellipsizeMode="tail">
                      {formatPlayerName(event.display_name || event.name)}
                    </Text>
                    <Text style={styles.eventMinute}>{`${event.minute}'`}</Text>
                  </View>
                ))}
              </View>
              <View style={styles.awayScorers}>
                {visibleAwayEvents.map((event, index) => (
                  <View key={index} style={styles.awayEventRow}>
                    <Text style={styles.eventMinute}>{`${event.minute}'`}</Text>
                    <Text style={styles.eventName} numberOfLines={1} ellipsizeMode="tail">
                      {formatPlayerName(event.display_name || event.name)}
                    </Text>
                    <View style={styles.eventIconWrap}>
                      <EventIcon typeId={event.type ?? 0} size="small" />
                    </View>
                  </View>
                ))}
              </View>
            </View>
            {hasMoreScorers ? (
              <TouchableRipple
                onPress={() => setShowAllScorers((prev) => !prev)}
                style={styles.expandButton}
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
            <View style={styles.shootoutRow}>
              <View style={styles.shootoutHome}>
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
              <View style={styles.shootoutAway}>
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
              <View style={styles.infoChip}>
                <Image source={WHISTLE_ICON_WHITE} style={styles.infoIcon} contentFit="contain" />
                <Text style={styles.infoText} numberOfLines={1}>
                  {refereeLabel}
                </Text>
              </View>
              <View style={styles.infoChip}>
                <Image source={STADIUM_ICON_WHITE} style={styles.infoIcon} contentFit="contain" />
                <Text style={styles.infoText} numberOfLines={1}>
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
