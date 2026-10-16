// File: src/modules/match/completed/events/components/EventRow.tsx
// Descrizione: Riga evento (timeline) per la lista eventi di un match completato.
// Responsabilità: Nodo-minuto sulla spina centrale, chip colorato per tipo, nodo-punteggio ai gol,
// blocco cambi e blocco VAR centrato; allineamento casa (sx) / trasferta (dx).
// Utilizzo: Renderizzata dalla MatchEventsTabScreen all'interno della lista eventi.

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';

// Import componenti/moduli interni
import { useAppTheme } from '@/core/theme';
import { formatPlayerName } from '@/shared/utils/format';

import { me } from '../i18n/register';
import type { RawEvent } from '../types';
import {
  EVENT_TYPE,
  GOAL_EVENT_TYPES,
  formatEventMinuteLabel,
  isHomeTeamEvent,
  isPenaltyShootoutEvent,
  resolveEventCategory,
  toMinuteNumber,
  type EventCategory,
} from '../utils/events';

import { EventIcon } from './EventIconAdapter';

type AppThemeShape = ReturnType<typeof useAppTheme>;

// Alpha su colori hex del tema (accent/danger/warning/info/textPrimary).
const withAlpha = (hex: string, alpha: number): string => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!m) return hex;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Categoria evento -> tinta chip (colore icona-accento + sfondo traslucido).
function resolveTint(category: EventCategory, theme: AppThemeShape): { color: string; bg: string } {
  switch (category) {
    case 'goal':
      return { color: theme.colors.accent, bg: withAlpha(theme.colors.accent, 0.16) };
    case 'ownGoal':
    case 'penaltyMissed':
    case 'red':
      return { color: theme.colors.danger, bg: withAlpha(theme.colors.danger, 0.16) };
    case 'yellow':
      return { color: theme.colors.warning, bg: withAlpha(theme.colors.warning, 0.16) };
    case 'substitution':
    case 'var':
      return { color: theme.colors.info, bg: withAlpha(theme.colors.info, 0.16) };
    default:
      return { color: theme.colors.textMuted, bg: withAlpha(theme.colors.textPrimary, 0.1) };
  }
}

// Nome e ruolo: EventRow — componente di riga per un singolo evento del match.
interface Props {
  event: RawEvent;
  homeTeamId: string | number;
  nextEvent?: RawEvent | null;
  previousEvent?: RawEvent | null;
  score?: { home: number; away: number } | null;
}

type EventRowStyles = ReturnType<typeof buildStyles>;

function formatEventPerson(displayName?: string | null, name?: string | null): string {
  return displayName ? formatPlayerName(displayName) : (name ?? '');
}

function shouldShowPenaltyInfo(event: RawEvent, nextEvent?: RawEvent | null): boolean {
  if (!nextEvent || nextEvent.type?.id !== 16) return false;
  const currentMinute = toMinuteNumber(event.minute);
  const nextMinute = toMinuteNumber(nextEvent.minute);
  if (currentMinute === null || nextMinute === null) return false;
  const diff = nextMinute - currentMinute;
  return diff >= 0 && diff <= 6;
}

function getPreviousGoalReview(event: RawEvent, previousEvent?: RawEvent | null): string | null {
  if (!previousEvent || !GOAL_EVENT_TYPES.has(previousEvent.type?.id ?? -1)) return null;
  const currentMinute = toMinuteNumber(event.minute);
  const previousMinute = toMinuteNumber(previousEvent.minute);
  if (currentMinute === null || previousMinute === null) return null;
  const diff = currentMinute - previousMinute;
  if (diff < 0 || diff > 5) return null;

  const reviewedPlayer = formatEventPerson(
    previousEvent.player?.display_name,
    previousEvent.player?.name,
  );
  return me('var.previous_goal_review', 'Revisione VAR sul gol di {{player}}', {
    player: reviewedPlayer || String(previousEvent.player_id ?? 'N/D'),
  });
}

function getVarSecondaryLine({
  event,
  infoKey,
  nextEvent,
  playerName,
  previousEvent,
}: Pick<Props, 'event' | 'nextEvent' | 'previousEvent'> & {
  infoKey?: string;
  playerName: string;
}): string | null {
  const team = event.participant?.name?.trim() ?? String(event.participant_id ?? 'N/D');
  const player = playerName || String(event.player_id ?? 'N/D');
  if (infoKey === 'foul') {
    return me(
      'var.goal_disallowed_foul',
      'Gol annullato per la squadra {{team}} per un fallo commesso da {{player}}',
      { team, player },
    );
  }
  if (infoKey === 'handball') {
    return me(
      'var.goal_disallowed_handball',
      'Gol annullato per la squadra {{team}} per un fallo di mano commesso da {{player}}',
      { team, player },
    );
  }
  if (infoKey === 'offside') {
    return me(
      'var.goal_disallowed_offside',
      'Gol annullato per la squadra {{team}} per fuorigioco di {{player}}',
      { team, player },
    );
  }
  if (shouldShowPenaltyInfo(event, nextEvent)) {
    return me('var.penalty_assigned', 'Rigore assegnato per {{team}}', { team });
  }
  return getPreviousGoalReview(event, previousEvent);
}

function EventChip({
  backgroundColor,
  styles,
  typeId,
}: {
  backgroundColor: string;
  styles: EventRowStyles;
  typeId: number;
}): React.JSX.Element {
  return (
    <View style={[styles.chip, { backgroundColor }]}>
      <EventIcon typeId={typeId} size="small" />
    </View>
  );
}

function VarEventRow({
  event,
  minuteLabel,
  secondaryLine,
  styles,
  tint,
}: {
  event: RawEvent;
  minuteLabel: string;
  secondaryLine: string | null;
  styles: EventRowStyles;
  tint: { color: string; bg: string };
}): React.JSX.Element {
  const title = event.type?.name?.trim() || 'VAR';
  return (
    <View style={styles.varContainer}>
      <View style={styles.varCard}>
        <View style={styles.varHeaderRow}>
          <View style={[styles.chip, styles.varChip, { backgroundColor: tint.bg }]}>
            <EventIcon typeId={event.type?.id ?? EVENT_TYPE.VAR} size="small" />
          </View>
          <Text style={styles.varTitle} numberOfLines={1}>
            {title}
          </Text>
          {minuteLabel ? <Text style={styles.varMinute}>{minuteLabel}</Text> : null}
        </View>
        {secondaryLine ? (
          <Text style={styles.varSecondary} numberOfLines={2} ellipsizeMode="tail">
            {secondaryLine}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function EventNames({
  isHome,
  isSubstitution,
  playerName,
  relatedPlayerName,
  showRelatedPlayer,
  styles,
}: {
  isHome: boolean;
  isSubstitution: boolean;
  playerName: string;
  relatedPlayerName: string;
  showRelatedPlayer: boolean;
  styles: EventRowStyles;
}): React.JSX.Element {
  const nameStyle = [styles.name, isHome ? styles.textRight : styles.textLeft];
  const relatedStyle = [styles.related, isHome ? styles.textRight : styles.textLeft];
  return (
    <View style={isHome ? styles.namesHome : styles.namesAway}>
      {isSubstitution ? (
        <View style={styles.subLine}>
          <Text style={nameStyle} numberOfLines={1} ellipsizeMode="tail">
            {playerName}
          </Text>
        </View>
      ) : (
        <Text style={nameStyle} numberOfLines={1} ellipsizeMode="tail">
          {playerName}
        </Text>
      )}
      {showRelatedPlayer ? (
        isSubstitution ? (
          <View style={styles.subLine}>
            <Text style={relatedStyle} numberOfLines={1} ellipsizeMode="tail">
              {relatedPlayerName}
            </Text>
          </View>
        ) : (
          <Text style={relatedStyle} numberOfLines={1} ellipsizeMode="tail">
            {relatedPlayerName}
          </Text>
        )
      ) : null}
    </View>
  );
}

function TimelineNode({
  isGoal,
  isShootout,
  minuteLabel,
  scoreLabel,
  styles,
  tintColor,
}: {
  isGoal: boolean;
  isShootout: boolean;
  minuteLabel: string;
  scoreLabel: string | null;
  styles: EventRowStyles;
  tintColor: string;
}): React.JSX.Element {
  if (isShootout) {
    return <View style={[styles.shootoutDot, { backgroundColor: tintColor }]} />;
  }
  if (isGoal && scoreLabel) {
    return (
      <View style={styles.goalNode}>
        <View style={styles.scorePill}>
          <Text style={styles.scoreText}>{scoreLabel}</Text>
        </View>
        {minuteLabel ? <Text style={styles.goalMinute}>{minuteLabel}</Text> : null}
      </View>
    );
  }
  return (
    <View style={styles.minutePill} testID="match-event-minute">
      {minuteLabel ? <Text style={styles.minuteText}>{minuteLabel}</Text> : null}
    </View>
  );
}

function Row({ event, homeTeamId, nextEvent, previousEvent, score = null }: Props) {
  const theme = useAppTheme();
  const isVar = event.type?.id === EVENT_TYPE.VAR;
  const isRealSub = event.type?.id === EVENT_TYPE.SUBSTITUTION;
  const isHome = isHomeTeamEvent(event, homeTeamId);
  const isShootout = isPenaltyShootoutEvent(event);
  const category = resolveEventCategory(event);
  const isGoal = category === 'goal' || category === 'ownGoal';
  const tint = resolveTint(category, theme);

  const playerName = formatEventPerson(event.player?.display_name, event.player?.name);
  const relatedPlayerName = formatEventPerson(
    event.related_player?.display_name,
    event.related_player?.name,
  );

  const infoValue = event.info?.trim();
  const infoKey = infoValue?.toLowerCase();
  const minuteLabel = formatEventMinuteLabel(event);
  const scoreLabel = score ? `${score.home} - ${score.away}` : null;
  const styles = useMemo(() => buildStyles(theme), [theme]);

  if (isVar) {
    return (
      <VarEventRow
        event={event}
        minuteLabel={minuteLabel}
        secondaryLine={getVarSecondaryLine({
          event,
          infoKey,
          nextEvent,
          playerName,
          previousEvent,
        })}
        styles={styles}
        tint={tint}
      />
    );
  }

  const chip = <EventChip backgroundColor={tint.bg} styles={styles} typeId={event.type?.id ?? 0} />;
  const names = (
    <EventNames
      isHome={isHome}
      isSubstitution={isRealSub}
      playerName={playerName}
      relatedPlayerName={relatedPlayerName}
      showRelatedPlayer={Boolean(relatedPlayerName && (isRealSub || event.type?.id === 14))}
      styles={styles}
    />
  );

  return (
    <View style={styles.row}>
      <View style={styles.sideLeft}>
        {isHome ? (
          <>
            {names}
            {chip}
          </>
        ) : null}
      </View>

      <View style={styles.center}>
        <View style={styles.connector} />
        <TimelineNode
          isGoal={isGoal}
          isShootout={isShootout}
          minuteLabel={minuteLabel}
          scoreLabel={scoreLabel}
          styles={styles}
          tintColor={tint.color}
        />
        <View style={styles.connector} />
      </View>

      <View style={styles.sideRight}>
        {!isHome ? (
          <>
            {chip}
            {names}
          </>
        ) : null}
      </View>
    </View>
  );
}

function buildStyles(theme: AppThemeShape) {
  return {
    center: { alignItems: 'center', justifyContent: 'center', width: 58 },
    chip: {
      alignItems: 'center',
      borderRadius: theme.radius.sm,
      height: 28,
      justifyContent: 'center',
      width: 28,
    },
    connector: {
      backgroundColor: theme.colors.border,
      flex: 1,
      minHeight: 6,
      width: 2,
    },
    goalMinute: { color: theme.colors.textMuted, fontSize: 10 },
    goalNode: { alignItems: 'center', gap: 2, marginVertical: 3 },
    minutePill: {
      backgroundColor: theme.colors.transparent,
      borderColor: theme.colors.border,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      marginVertical: 3,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 3,
    },
    minuteText: {
      color: theme.colors.textSecondary,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.xs,
    },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.textVariants.body.fontFamily,
      fontSize: theme.fontSizes.sm,
    },
    namesAway: { alignItems: 'flex-start', flexShrink: 1, gap: 1, minWidth: 0 },
    namesHome: { alignItems: 'flex-end', flexShrink: 1, gap: 1, minWidth: 0 },
    related: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    row: { alignItems: 'stretch', flexDirection: 'row', minHeight: 46 },
    scorePill: {
      backgroundColor: theme.colors.accent,
      borderRadius: theme.radius.sm,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    scoreText: {
      color: theme.colors.accentContrast,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.sm,
    },
    shootoutDot: { borderRadius: 5, height: 10, marginVertical: 6, width: 10 },
    sideLeft: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'flex-end',
      paddingRight: 4,
    },
    sideRight: {
      alignItems: 'center',
      flex: 1,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'flex-start',
      paddingLeft: 4,
    },
    subLine: { alignItems: 'center', flexDirection: 'row', gap: 3 },
    textLeft: { textAlign: 'left' },
    textRight: { textAlign: 'right' },
    varCard: {
      alignItems: 'center',
      backgroundColor: withAlpha(theme.colors.info, 0.1),
      borderColor: withAlpha(theme.colors.info, 0.28),
      borderRadius: theme.radius.md,
      borderWidth: 1,
      gap: 3,
      maxWidth: '86%',
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
    },
    varChip: { height: 24, width: 24 },
    varContainer: { alignItems: 'center', paddingVertical: theme.spacing.sm, width: '100%' },
    varHeaderRow: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
    varMinute: { color: theme.colors.textMuted, fontSize: theme.fontSizes.xs },
    varSecondary: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.xs,
      textAlign: 'center',
    },
    varTitle: {
      color: theme.colors.info,
      fontFamily: theme.textVariants.label.fontFamily,
      fontSize: theme.fontSizes.sm,
    },
  } as const;
}

// Esportazioni: EventRow è memoizzata per evitare re-render inutili nella lista eventi.
export const EventRow = memo(Row);
