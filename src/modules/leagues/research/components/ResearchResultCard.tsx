// File: src/modules/leagues/research/components/ResearchResultCard.tsx
// Descrizione: Card di un candidato della ricerca "in ritardo": giocatore, badge pressione,
//   ritardo hero (partite + minuti senza l'evento), volume medio e prossima/ultima partita.
// Responsabilità: Presentazionale puro su un ResearchResult + tono pressione.

import { ChevronRight, Flame, Target } from 'lucide-react-native';
import React, { memo, useMemo } from 'react';
import { Pressable, View } from 'react-native';

import { Text, useAppTheme } from '@/core/theme';
import { Image } from '@/shared/components/SafeImage';

import { lr } from '../i18n/register';
import type { ResearchMatch, ResearchPlayer, ResearchResult, ResearchTeam } from '../types';
import { toShortDate } from '../utils/formatters';
import type { PressureTier } from '../utils/pressure';

import {
  createResearchResultCardStyles,
  type ResearchResultCardStyles,
} from './ResearchResultCard.styles';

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

function getTierPresentation(tier: PressureTier, theme: ReturnType<typeof useAppTheme>) {
  if (tier === 'alta')
    return { color: theme.colors.warning, label: lr('pressure.alta', 'Alta pressione') };
  if (tier === 'media')
    return { color: theme.colors.accent, label: lr('pressure.media', 'Media pressione') };
  return { color: theme.colors.textMuted, label: lr('pressure.bassa', 'Bassa pressione') };
}

function ResearchTeamHistory({
  player,
  styles,
}: {
  player: ResearchPlayer;
  styles: ResearchResultCardStyles;
}) {
  if (!player.currentTeam && !player.previousTeam) return null;
  return (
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
  );
}

function ResearchMatchRow({
  accent,
  label,
  match,
  onPress,
  playerId,
  styles,
  theme,
}: {
  accent: boolean;
  label: string;
  match: ResearchMatch | null;
  onPress: ((match: ResearchMatch) => void) | null;
  playerId: number;
  styles: ResearchResultCardStyles;
  theme: ReturnType<typeof useAppTheme>;
}) {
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
  const content = (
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

  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${text}`}
      onPress={() => onPress(match)}
      testID={`league.research.match.${accent ? 'next' : 'last'}.${playerId}`}
    >
      {content}
    </Pressable>
  );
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
  const styles = useMemo(() => createResearchResultCardStyles(theme), [theme]);

  const { color: tierColor, label: tierLabel } = getTierPresentation(tier, theme);

  const player = result.player;
  const avg = result.categoryAverage;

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

      <ResearchTeamHistory player={player} styles={styles} />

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
        <ResearchMatchRow
          accent
          label={lr('match.next', 'Prossima')}
          match={result.nextMatch}
          onPress={onOpenNextMatch}
          playerId={player.id}
          styles={styles}
          theme={theme}
        />
        <ResearchMatchRow
          accent={false}
          label={lr('match.last', 'Ultima')}
          match={result.lastMatch}
          onPress={(match) => onOpenLastMatch(player, match)}
          playerId={player.id}
          styles={styles}
          theme={theme}
        />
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
