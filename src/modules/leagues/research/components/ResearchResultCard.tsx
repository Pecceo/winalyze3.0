// File: src/modules/leagues/research/components/ResearchResultCard.tsx
// Descrizione: Card di un candidato della ricerca "in ritardo": giocatore, badge pressione,
//   ritardo hero (partite + minuti senza l'evento), volume medio e prossima/ultima partita.
// Responsabilità: Presentazionale puro su un ResearchResult + tono pressione.

import { ChevronRight, Flame, Target } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';
import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { lr } from '../i18n/register';
import type { ResearchMatch, ResearchPlayer, ResearchResult, ResearchTeam } from '../types';
import { toShortDate } from '../utils/formatters';
import type { PressureTier } from '../utils/pressure';

type Props = {
  result: ResearchResult;
  eventLabel: string;
  volumeLabel: string;
  minutesLabel: string;
  matchesLabel: string;
  tier: PressureTier;
  onOpenLastMatch: (player: ResearchPlayer, match: ResearchMatch) => void;
  onOpenNextMatch: (match: ResearchMatch) => void;
  onOpenSeasonStats: (player: ResearchPlayer) => void;
};

function opponentOf(match: ResearchMatch, playerTeamId: number | null): ResearchTeam | null {
  if (playerTeamId === null) return null;
  if (match.home?.id === playerTeamId) return match.away;
  if (match.away?.id === playerTeamId) return match.home;
  return null;
}

function isNavigable(match: ResearchMatch | null): match is ResearchMatch {
  return Boolean(match && Number.isFinite(Number(match.id)) && Number(match.id) > 0);
}

export const ResearchResultCard = memo(function ResearchResultCard({
  result,
  eventLabel,
  volumeLabel,
  minutesLabel,
  matchesLabel,
  tier,
  onOpenLastMatch,
  onOpenNextMatch,
  onOpenSeasonStats,
}: Props) {
  const theme = useAppTheme();
  const styles = useMemo(() => {
    const next: {
      avatar: ImageStyle;
      avatarWrap: ViewStyle;
      badge: ViewStyle;
      badgeText: TextStyle;
      card: ViewStyle;
      delayRow: ViewStyle;
      delayUnit: TextStyle;
      delayValue: TextStyle;
      footer: ViewStyle;
      header: ViewStyle;
      matchChip: ViewStyle;
      matchLabel: TextStyle;
      matchText: TextStyle;
      metaRow: ViewStyle;
      name: TextStyle;
      nameWrap: ViewStyle;
      statsBtn: ViewStyle;
      statsText: TextStyle;
      team: TextStyle;
      teamBlock: ViewStyle;
      teamLogo: ImageStyle;
      teamRow: ViewStyle;
      volumeChip: ViewStyle;
      volumeText: TextStyle;
    } = {
      avatar: { borderRadius: 17, height: 34, width: 34 },
      avatarWrap: {
        alignItems: 'center',
        backgroundColor: theme.colors.white,
        borderRadius: 19,
        height: 38,
        justifyContent: 'center',
        overflow: 'hidden',
        padding: 2,
        width: 38,
      },
      badge: {
        alignItems: 'center',
        borderRadius: theme.radius.pill,
        flexDirection: 'row',
        gap: 3,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: 3,
      },
      badgeText: {
        fontFamily: theme.fonts.semibold,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
      },
      card: {
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.lg,
        borderWidth: 0,
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.md,
      },
      delayRow: { alignItems: 'flex-end', flexDirection: 'row', gap: theme.spacing.xs },
      delayUnit: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.sm,
        paddingBottom: 3,
      },
      delayValue: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.bold,
        fontSize: theme.fontSizes['2xl'],
        lineHeight: theme.fontSizes['2xl'],
      },
      footer: { gap: theme.spacing.xs, marginTop: theme.spacing.md },
      header: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.sm,
      },
      matchChip: {
        alignItems: 'center',
        flexDirection: 'row',
        flex: 1,
        gap: theme.spacing.xs,
      },
      matchLabel: {
        color: theme.colors.textMuted,
        fontFamily: theme.fonts.medium,
        fontSize: Math.max(10, theme.fontSizes.xs - 1),
        width: 62,
      },
      matchText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.sm,
        flexShrink: 1,
      },
      metaRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.sm,
        marginTop: theme.spacing.sm,
      },
      name: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.md,
      },
      nameWrap: { flex: 1, minWidth: 0 },
      statsBtn: {
        alignSelf: 'flex-end',
        borderColor: theme.colors.accent,
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.xs,
      },
      statsText: {
        color: theme.colors.accent,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.xs,
      },
      team: {
        color: theme.colors.textMuted,
        flexShrink: 1,
        fontFamily: theme.fonts.regular,
        fontSize: theme.fontSizes.xs,
      },
      teamBlock: {
        gap: 2,
        marginBottom: theme.spacing.sm,
        paddingLeft: 38 + theme.spacing.sm,
        paddingRight: theme.spacing.xs,
      },
      teamLogo: { borderRadius: 7, height: 14, width: 14 },
      teamRow: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: theme.spacing.xs,
        minWidth: 0,
      },
      volumeChip: {
        alignItems: 'center',
        backgroundColor: theme.colors.transparent,
        borderRadius: theme.radius.sm,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        paddingHorizontal: theme.spacing.sm,
        paddingVertical: theme.spacing.xs,
      },
      volumeText: {
        color: theme.colors.textSecondary,
        fontFamily: theme.fonts.medium,
        fontSize: theme.fontSizes.xs,
      },
    };
    return next;
  }, [theme]);

  const tierColor =
    tier === 'alta'
      ? theme.colors.warning
      : tier === 'media'
        ? theme.colors.accent
        : theme.colors.textMuted;
  const tierLabel =
    tier === 'alta'
      ? lr('pressure.alta', 'Alta pressione')
      : tier === 'media'
        ? lr('pressure.media', 'Media pressione')
        : lr('pressure.bassa', 'Bassa pressione');

  const player = result.player;
  const avg = result.categoryAverage;

  const renderMatch = (
    label: string,
    match: ResearchMatch | null,
    onPress: ((m: ResearchMatch) => void) | null,
    accent: boolean,
  ) => {
    if (!isNavigable(match)) {
      return (
        <View style={styles.metaRow}>
          <Text style={styles.matchLabel}>{label}</Text>
          <Text style={styles.matchText}>—</Text>
        </View>
      );
    }
    const opponent = opponentOf(match, match.playerTeamId);
    const date = toShortDate(match.date);
    const text = opponent ? `vs ${opponent.name}${date ? ` · ${date}` : ''}` : (date ?? '—');
    const inner = (
      <View style={styles.metaRow}>
        <Text style={styles.matchLabel}>{label}</Text>
        <View style={styles.matchChip}>
          {opponent?.logoUrl ? (
            <Image source={{ uri: opponent.logoUrl }} style={styles.teamLogo} />
          ) : null}
          <Text
            style={[styles.matchText, accent ? { color: theme.colors.accent } : null]}
            numberOfLines={1}
          >
            {text}
          </Text>
        </View>
        {accent ? <ChevronRight size={15} color={theme.colors.accent} /> : null}
      </View>
    );
    if (!onPress) return inner;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${text}`}
        onPress={() => onPress(match)}
        testID={`league.research.match.${accent ? 'next' : 'last'}.${player.id}`}
      >
        {inner}
      </Pressable>
    );
  };

  return (
    <View style={styles.card} testID={`league.research.player.${player.id}`}>
      <View style={styles.header}>
        <View style={styles.avatarWrap}>
          <Image source={{ uri: player.photoUrl }} style={styles.avatar} contentFit="cover" />
        </View>
        <View style={styles.nameWrap}>
          <Text style={styles.name} numberOfLines={1}>
            {player.name}
          </Text>
        </View>
        <View style={styles.badge}>
          {tier === 'alta' ? <Flame size={12} color={tierColor} /> : null}
          <Text style={[styles.badgeText, { color: tierColor }]}>{tierLabel}</Text>
        </View>
      </View>

      {player.currentTeam || player.previousTeam ? (
        <View style={styles.teamBlock}>
          {player.currentTeam ? (
            <View style={styles.teamRow}>
              {player.currentTeam.logoUrl ? (
                <Image source={{ uri: player.currentTeam.logoUrl }} style={styles.teamLogo} />
              ) : null}
              <Text style={styles.team} numberOfLines={1}>
                {lr('team.current', 'Attuale')} · {player.currentTeam.name}
              </Text>
            </View>
          ) : null}
          {player.previousTeam ? (
            <View style={styles.teamRow}>
              {player.previousTeam.logoUrl ? (
                <Image source={{ uri: player.previousTeam.logoUrl }} style={styles.teamLogo} />
              ) : null}
              <Text style={styles.team} numberOfLines={1}>
                {lr('team.previous', 'Precedente')} · {player.previousTeam.name}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.delayRow}>
        <Text style={styles.delayValue}>{result.delayMatches}</Text>
        <Text style={styles.delayUnit}>
          {matchesLabel} · {result.delayMinutes} {minutesLabel} {lr('withoutPrefix', 'senza')}{' '}
          {eventLabel}
        </Text>
      </View>

      {typeof avg === 'number' && Number.isFinite(avg) ? (
        <View style={styles.metaRow}>
          <View style={styles.volumeChip} testID={`league.research.average.${player.id}`}>
            <Target size={13} color={theme.colors.textSecondary} />
            <Text style={styles.volumeText}>
              {lr('mediaPrefix', 'media')} {avg.toFixed(1)} {volumeLabel}
            </Text>
          </View>
        </View>
      ) : null}

      <View style={styles.footer}>
        {renderMatch(
          lr('match.next', 'Prossima'),
          result.nextMatch,
          (m) => onOpenNextMatch(m),
          true,
        )}
        {renderMatch(
          lr('match.last', 'Ultima'),
          result.lastMatch,
          (m) => onOpenLastMatch(player, m),
          false,
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={lr('actions.openSeasonStats', 'Stats')}
          onPress={() => onOpenSeasonStats(player)}
          style={styles.statsBtn}
          testID={`league.research.seasonStats.${player.id}`}
        >
          <Text style={styles.statsText}>{lr('actions.openSeasonStats', 'Stats')}</Text>
        </Pressable>
      </View>
    </View>
  );
});

ResearchResultCard.displayName = 'ResearchResultCard';
