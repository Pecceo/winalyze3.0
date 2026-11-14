// File: src/modules/homepage/today/components/MatchCard.tsx
// Descrizione: Card presentazionale per una partita (tab Today).
// Responsabilità: Mostrare orario, squadre e punteggio; notifica stato.

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { Surface, TouchableRipple } from 'react-native-paper';

// Import helper/utilità
import { t, useLocale } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';
import { formatTimeLocal } from '@/shared/datetime/timezone';

// Import componenti/modulo
import { ht } from '../i18n/register';
import type { Match } from '../services/schemas';
import { withAlpha } from '../utils/color';
import { classifyTodayStatus } from '../utils/today';

export type MatchCardProps = {
  match: Match;
  onPress: () => void;
  accessibilityLabel?: string;
  testID?: string;
  onPressIn?: () => void;
  isLast?: boolean;
};

type TeamSideStyles = {
  logo: ImageStyle;
  placeholder: ViewStyle;
  teamCol: ViewStyle;
  teamColAway: ViewStyle;
  teamName: TextStyle;
  teamNameAway: TextStyle;
};

type ScoreStyles = {
  score: TextStyle;
  scoreCol: ViewStyle;
  scoreRow: ViewStyle;
  scoreSep: TextStyle;
  timeCentered: TextStyle;
};

function resolveMatchCardModel(match: Match, locale: string) {
  const time = match.date ? formatTimeLocal(match.date, { locale }) : '--:--';
  const phase = classifyTodayStatus(match.status);
  const finished = phase === 'finished';
  const homeName = match.home_team?.name ?? t('common.unknown', 'Sconosciuto');
  const awayName = match.away_team?.name ?? t('common.unknown', 'Sconosciuto');
  const rawStatus = (match.status ?? '').trim().toUpperCase();
  const statusKey = ['POST', 'POSTPONED'].includes(rawStatus) ? 'postponed'
    : ['SUSP', 'SUSPENDED'].includes(rawStatus) ? 'suspended'
    : ['CANCL', 'CANC', 'CANCELLED'].includes(rawStatus) ? 'cancelled'
    : ['ABAN', 'ABANDONED'].includes(rawStatus) ? 'abandoned'
    : ['DELAYED', 'DELA'].includes(rawStatus) ? 'delayed'
    : ['AWARDED', 'AWAR', 'WO'].includes(rawStatus) ? 'awarded'
    : ['INT', 'INTERRUPTED'].includes(rawStatus) ? 'interrupted' : 'unknown';
  return {
    awayLogoUri: match.away_team?.logo || undefined,
    awayName,
    fallbackA11y: `${ht('card.accessibility', 'Partita')}: ${homeName} vs ${awayName} - ${time}`,
    finished,
    finalLabel: rawStatus === 'AET' ? 'AET' : ['FTP', 'FT_PEN'].includes(rawStatus) ? 'PEN' : ht('status.finished', 'Finale').toUpperCase(),
    homeLogoUri: match.home_team?.logo || undefined,
    homeName,
    isUpcoming: phase === 'upcoming',
    isSpecial: phase === 'special',
    isUnavailable: phase === 'special' || phase === 'unknown',
    isUnknown: phase === 'unknown',
    statusLabel: ht(`status.${statusKey}`, 'Stato non verificato'),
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
  const logo = logoUri ? <Image
    source={logoUri || undefined}
    style={styles.logo}
    contentFit="contain"
    cachePolicy="memory-disk"
    onError={() => logger.warn('MatchCard.logo:error', { side, uri: logoUri, id: matchId })}
  /> : <View style={[styles.logo, styles.placeholder]} />;
  const nameText = <Text style={[styles.teamName, side === 'away' && styles.teamNameAway]} numberOfLines={1} ellipsizeMode="tail" adjustsFontSizeToFit minimumFontScale={0.72}>
    {name}
  </Text>;
  return (
    <View style={[styles.teamCol, side === 'away' && styles.teamColAway]}>
      {side === 'away' ? <>{nameText}{logo}</> : <>{logo}{nameText}</>}
    </View>
  );
});

const MatchScore = memo(function MatchScore({
  awayScore,
  finished,
  homeScore,
  isUpcoming,
  isUnknown,
  styles,
  time,
}: {
  awayScore: Match['score_away'];
  finished: boolean;
  homeScore: Match['score_home'];
  isUpcoming: boolean;
  isUnknown: boolean;
  styles: ScoreStyles;
  time: string;
}) {
  return (
    <View style={styles.scoreCol}>
      {finished ? (
        <View style={styles.scoreRow}>
          <Text style={styles.score}>{homeScore ?? '-'}</Text>
          <Text style={styles.scoreSep}>-</Text>
          <Text style={styles.score}>{awayScore ?? '-'}</Text>
        </View>
      ) : isUpcoming ? (
        <Text style={styles.timeCentered} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{time}</Text>
      ) : <Text style={styles.timeCentered} numberOfLines={1}>{isUnknown ? '?' : '—'}</Text>}
    </View>
  );
});

export function MatchCard({
  match,
  onPress,
  accessibilityLabel,
  testID,
  onPressIn,
  isLast = false,
}: MatchCardProps) {
  const theme = useAppTheme();
  const locale = useLocale();
  const cardRadius = theme.radius.md;
  const timeFontSize = Math.round((theme.fontSizes.md + theme.fontSizes.lg) / 2);
  const teamNameSize = Math.max(11, theme.fontSizes.xs);
  const logoSize = 24;
  const model = resolveMatchCardModel(match, locale);

  const styles = useMemo(() => {
    const next: {
      card: ViewStyle;
      cardLast: ViewStyle;
      cardClip: ViewStyle;
      finishedChip: ViewStyle;
      finishedChipText: TextStyle;
      logo: ImageStyle;
      placeholder: ViewStyle;
      score: TextStyle;
      scoreCol: ViewStyle;
      scoreRow: ViewStyle;
      scoreSep: TextStyle;
      specialStatus: TextStyle;
      teamCol: ViewStyle;
      teamColAway: ViewStyle;
      teamName: TextStyle;
      teamNameAway: TextStyle;
      teamsRow: ViewStyle;
      touch: ViewStyle;
      touchContent: ViewStyle;
      time: TextStyle;
      timeCentered: TextStyle;
      timeRow: ViewStyle;
    } = {
      card: {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.glassBorder,
        borderRadius: 0,
        borderWidth: StyleSheet.hairlineWidth,
        marginBottom: 0,
      },
      cardClip: {
        borderRadius: 0,
        overflow: 'hidden',
        position: 'relative',
      },
      cardLast: { borderBottomLeftRadius: cardRadius, borderBottomRightRadius: cardRadius },
      finishedChip: {
        alignSelf: 'center',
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
      logo: {
        backgroundColor: theme.colors.transparent,
        height: logoSize,
        width: logoSize,
      },
      placeholder: { backgroundColor: withAlpha(theme.colors.textMuted, 0.18), borderRadius: logoSize / 2 },
      score: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: timeFontSize,
      },
      scoreCol: { alignItems: 'center', width: 58 },
      scoreRow: { alignItems: 'center', flexDirection: 'row' },
      scoreSep: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: timeFontSize,
        marginHorizontal: theme.spacing.sm,
      },
      specialStatus: { color: theme.colors.textMuted, fontFamily: theme.fonts.medium, fontSize: teamNameSize, marginTop: theme.spacing.xs, textAlign: 'center' },
      teamCol: { alignItems: 'center', columnGap: 4, flex: 1, flexDirection: 'row', minWidth: 0 },
      teamColAway: { justifyContent: 'flex-end' },
      teamName: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: teamNameSize,
        flexShrink: 1,
        textAlign: 'left',
      },
      teamNameAway: { textAlign: 'right' },
      teamsRow: { alignItems: 'center', columnGap: 4, flexDirection: 'row', justifyContent: 'space-between' },
      touch: { borderRadius: cardRadius },
      touchContent: {
        paddingHorizontal: theme.spacing.md,
        minHeight: 48,
        paddingVertical: theme.spacing.xs,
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
    () => ({ logo: styles.logo, placeholder: styles.placeholder, teamCol: styles.teamCol, teamColAway: styles.teamColAway, teamName: styles.teamName, teamNameAway: styles.teamNameAway }),
    [styles],
  );
  const scoreStyles = useMemo<ScoreStyles>(
    () => ({
      score: styles.score,
      scoreCol: styles.scoreCol,
      scoreRow: styles.scoreRow,
      scoreSep: styles.scoreSep,
      timeCentered: styles.timeCentered,
    }),
    [styles],
  );

  return (
    <Surface style={[styles.card, isLast && styles.cardLast]} elevation={0}>
      <View style={styles.cardClip}>
        <TouchableRipple
          accessibilityRole="button"
          accessibilityLabel={`${accessibilityLabel ?? model.fallbackA11y}, ${model.finished ? `${match.score_home ?? '–'} - ${match.score_away ?? '–'}, ${model.finalLabel}` : model.isUpcoming ? model.time : model.statusLabel}`}
          accessibilityHint={model.isUnavailable ? ht('card.unavailableHint', 'Mostra perché il dettaglio non è disponibile') : ht('card.hint', 'Apri i dettagli della partita')}
          testID={testID ?? `match-card-${match.id}`}
          style={styles.touch}
          onPress={onPress}
          onPressIn={onPressIn}
        >
          <View style={styles.touchContent}>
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
                isUnknown={model.isUnknown}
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
            {model.finished ? <View style={styles.finishedChip}><Text style={styles.finishedChipText}>{model.finalLabel}</Text></View> : null}
            {model.isSpecial ? <Text style={styles.specialStatus}>{model.statusLabel}</Text> : null}
          </View>
        </TouchableRipple>
      </View>
    </Surface>
  );
}
