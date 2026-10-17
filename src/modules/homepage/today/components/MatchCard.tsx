// File: src/modules/homepage/today/components/MatchCard.tsx
// Descrizione: Card presentazionale per una partita (tab Today).
// Responsabilità: Mostrare orario, squadre e punteggio; notifica stato.

// Import librerie di base
import { BlurView } from 'expo-blur';
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { formatTimeLocal } from '@/shared/datetime/timezone';

// Import componenti/modulo
import { ht } from '../i18n/register';
import type { Match } from '../services/schemas';
import { withAlpha } from '../utils/color';

export type MatchCardProps = {
  match: Match;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
  onPressIn?: () => void;
};

type TeamSideStyles = {
  logo: ImageStyle;
  teamCol: ViewStyle;
  teamName: TextStyle;
};

type ScoreStyles = {
  finishedChip: ViewStyle;
  finishedChipText: TextStyle;
  liveDot: ViewStyle;
  livePill: ViewStyle;
  livePillText: TextStyle;
  score: TextStyle;
  scoreCol: ViewStyle;
  scoreRow: ViewStyle;
  scoreSep: TextStyle;
  timeCentered: TextStyle;
};

function resolveMatchCardModel(match: Match) {
  const time = match.date ? formatTimeLocal(match.date) : '--:--';
  const finished = match.status === 'FT';
  const live = match.status === 'LIVE';
  const homeName = match.home_team?.name ?? t('common.unknown', 'Sconosciuto');
  const awayName = match.away_team?.name ?? t('common.unknown', 'Sconosciuto');
  return {
    awayLogoUri:
      match.away_team?.logo ||
      (match.away_team?.name
        ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(match.away_team.name)}`
        : undefined),
    awayName,
    fallbackA11y: `${ht('card.accessibility', 'Partita')}: ${homeName} vs ${awayName} - ${time}`,
    finished,
    homeLogoUri:
      match.home_team?.logo ||
      (match.home_team?.name
        ? `https://api.dicebear.com/7.x/initials/png?seed=${encodeURIComponent(match.home_team.name)}`
        : undefined),
    homeName,
    isUpcoming: !finished && !live,
    live,
    time,
  };
}

const MatchTeamSide = memo(function MatchTeamSide({
  logoUri,
  matchId,
  name,
  side,
  styles,
}: {
  logoUri?: string;
  matchId: Match['id'];
  name: string;
  side: 'home' | 'away';
  styles: TeamSideStyles;
}) {
  return (
    <View style={styles.teamCol}>
      <Image
        source={logoUri || undefined}
        style={styles.logo}
        contentFit="contain"
        cachePolicy="memory-disk"
        onError={() => logger.warn('MatchCard.logo:error', { side, uri: logoUri, id: matchId })}
      />
      <Text style={styles.teamName} numberOfLines={2}>
        {name}
      </Text>
    </View>
  );
});

const MatchScore = memo(function MatchScore({
  awayScore,
  finished,
  homeScore,
  isUpcoming,
  live,
  styles,
  time,
}: {
  awayScore: Match['score_away'];
  finished: boolean;
  homeScore: Match['score_home'];
  isUpcoming: boolean;
  live: boolean;
  styles: ScoreStyles;
  time: string;
}) {
  return (
    <View style={styles.scoreCol}>
      {finished || live ? (
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{homeScore ?? '-'}</Text>
          <Text style={styles.scoreSep}>-</Text>
          <Text style={styles.score}>{awayScore ?? '-'}</Text>
        </View>
      ) : isUpcoming ? (
        <Text style={styles.timeCentered}>{time}</Text>
      ) : null}
      {live ? (
        <View style={styles.livePill}>
          <View style={styles.liveDot} />
          <Text style={styles.livePillText}>{ht('status.live', 'Live').toUpperCase()}</Text>
        </View>
      ) : finished ? (
        <View style={styles.finishedChip}>
          <Text style={styles.finishedChipText}>
            {ht('status.finished', 'Finale').toUpperCase()}
          </Text>
        </View>
      ) : null}
    </View>
  );
});

export function MatchCard({
  match,
  onPress,
  accessibilityLabel,
  testID,
  onPressIn,
}: MatchCardProps) {
  const theme = useAppTheme();
  const blurIntensity = theme.mode === 'dark' ? 55 : 35;
  const cardRadius = theme.radius.md;
  const timeFontSize = Math.round((theme.fontSizes.md + theme.fontSizes.lg) / 2);
  const teamNameSize = Math.round((theme.fontSizes.xs + theme.fontSizes.sm) / 2);
  const logoSize = Math.round(theme.spacing['4xl']);
  const model = resolveMatchCardModel(match);

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      cardClip: ViewStyle;
      finishedChip: ViewStyle;
      finishedChipText: TextStyle;
      liveDot: ViewStyle;
      livePill: ViewStyle;
      livePillText: TextStyle;
      logo: ImageStyle;
      score: TextStyle;
      scoreCol: ViewStyle;
      scoreRow: ViewStyle;
      scoreSep: TextStyle;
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
        borderColor: theme.colors.glassBorder,
        borderRadius: cardRadius,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: theme.spacing.sm,
      },
      cardClip: {
        borderRadius: cardRadius,
        overflow: 'hidden',
        position: 'relative',
      },
      finishedChip: {
        backgroundColor: withAlpha(theme.colors.textMuted, 0.14),
        borderRadius: theme.radius.pill,
        marginTop: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      finishedChipText: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        letterSpacing: 0.4,
      },
      liveDot: {
        backgroundColor: theme.colors.white,
        borderRadius: 3,
        height: 5,
        marginRight: 4,
        width: 5,
      },
      livePill: {
        alignItems: 'center',
        backgroundColor: theme.colors.danger,
        borderRadius: theme.radius.pill,
        flexDirection: 'row',
        marginTop: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 1,
      },
      livePillText: {
        color: theme.colors.white,
        fontFamily: theme.fonts.bold,
        fontSize: Math.max(9, theme.fontSizes.xs - 1),
        letterSpacing: 0.4,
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
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: timeFontSize,
      },
      timeCentered: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: timeFontSize,
      },
      timeRow: { alignItems: 'center', marginBottom: theme.spacing.xs },
    };

    return next;
  }, [theme, cardRadius, logoSize, timeFontSize, teamNameSize]);
  const teamSideStyles = useMemo<TeamSideStyles>(
    () => ({ logo: styles.logo, teamCol: styles.teamCol, teamName: styles.teamName }),
    [styles],
  );
  const scoreStyles = useMemo<ScoreStyles>(
    () => ({
      finishedChip: styles.finishedChip,
      finishedChipText: styles.finishedChipText,
      liveDot: styles.liveDot,
      livePill: styles.livePill,
      livePillText: styles.livePillText,
      score: styles.score,
      scoreCol: styles.scoreCol,
      scoreRow: styles.scoreRow,
      scoreSep: styles.scoreSep,
      timeCentered: styles.timeCentered,
    }),
    [styles],
  );

  return (
    <Surface style={styles.card} elevation={1}>
      <View style={styles.cardClip}>
        <BlurView
          intensity={blurIntensity}
          tint={theme.mode === 'dark' ? 'dark' : 'light'}
          style={[StyleSheet.absoluteFill, { borderRadius: cardRadius }]}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: theme.colors.tabBarBg, borderRadius: cardRadius },
          ]}
        />
        <TouchableRipple
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? model.fallbackA11y}
          accessibilityHint={ht('card.hint', 'Apri i dettagli della partita')}
          testID={testID ?? `match-card-${match.id}`}
          style={styles.touch}
          onPress={onPress}
          onPressIn={onPressIn}
        >
          <View style={styles.touchContent}>
            {!model.isUpcoming && (
              <View style={styles.timeRow}>
                <Text style={styles.time}>{model.time}</Text>
              </View>
            )}

            <View style={styles.teamsRow}>
              <MatchTeamSide
                logoUri={model.homeLogoUri}
                matchId={match.id}
                name={model.homeName}
                side="home"
                styles={teamSideStyles}
              />
              <MatchScore
                awayScore={match.score_away}
                finished={model.finished}
                homeScore={match.score_home}
                isUpcoming={model.isUpcoming}
                live={model.live}
                styles={scoreStyles}
                time={model.time}
              />
              <MatchTeamSide
                logoUri={model.awayLogoUri}
                matchId={match.id}
                name={model.awayName}
                side="away"
                styles={teamSideStyles}
              />
            </View>
          </View>
        </TouchableRipple>
      </View>
    </Surface>
  );
}
