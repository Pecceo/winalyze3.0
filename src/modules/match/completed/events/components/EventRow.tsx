// File: src/modules/match/completed/events/components/EventRow.tsx
// Descrizione: Riga evento per la lista eventi di un match completato.
// Responsabilità: Mostrare minuto, giocatore coinvolto e icona evento, gestendo allineamento casa/trasferta.
// Utilizzo: Renderizzata dalla MatchEventsTabScreen all'interno della SectionList degli eventi.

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
  formatEventMinuteLabel,
  isHomeTeamEvent,
  isPenaltyShootoutEvent,
  toMinuteNumber,
} from '../utils/events';

import { EventIcon } from './EventIconAdapter';

// Nome e ruolo: EventRow — componente di riga per un singolo evento del match.
// Quando viene usata: all'interno della lista eventi della tab "Events" di un match completato.
// Note tecniche: logica di allineamento home/away e own-goal delegata a isHomeTeamEvent e costanti EVENT_TYPE.
interface Props {
  event: RawEvent;
  homeTeamId: string | number;
  nextEvent?: RawEvent | null;
}

function Row({ event, homeTeamId, nextEvent }: Props) {
  const theme = useAppTheme();
  // Stato e variabili locali
  const isVar = event.type?.id === EVENT_TYPE.VAR;
  const isSub = event.type?.id === EVENT_TYPE.SUBSTITUTION || event.type?.id === 14;
  const isHome = isHomeTeamEvent(event, homeTeamId);
  const showMinute = !isPenaltyShootoutEvent(event);

  const playerName = event.player?.display_name
    ? formatPlayerName(event.player.display_name)
    : (event.player?.name ?? '');
  const relatedPlayerName = event.related_player?.display_name
    ? formatPlayerName(event.related_player.display_name)
    : (event.related_player?.name ?? '');

  const infoValue = event.info?.trim();
  const infoKey = infoValue?.toLowerCase();

  const styles = useMemo(
    () =>
      ({
        away: {
          justifyContent: 'flex-start',
          paddingLeft: 2,
        },
        container: {
          alignItems: 'center',
          flexDirection: 'row',
          paddingVertical: theme.spacing.md,
        },
        dimmed: { opacity: 0.3 },
        home: {
          justifyContent: 'flex-end',
          paddingRight: 2,
        },
        iconPillLeft: {
          borderRadius: theme.radius.sm,
          marginRight: theme.spacing.xs,
          paddingHorizontal: theme.spacing.xs + theme.spacing.xs,
          paddingVertical: theme.spacing.xs / 2,
        },
        iconPillRight: {
          borderRadius: theme.radius.sm,
          marginLeft: theme.spacing.xs,
          paddingHorizontal: theme.spacing.xs + theme.spacing.xs,
          paddingVertical: theme.spacing.xs / 2,
        },
        minute: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          minWidth: 40,
          textAlign: 'center',
        },
        minuteCol: {
          alignItems: 'center',
          width: 44,
        },
        name: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.body.fontFamily,
        },
        namesLeft: {
          alignItems: 'flex-start',
        },
        namesRight: {
          alignItems: 'flex-end',
        },
        related: {
          color: theme.colors.textMuted,
          fontSize: theme.fontSizes.xs,
        },
        side: {
          alignItems: 'center',
          flex: 1,
          flexDirection: 'row',
        },
        varMainRow: {
          alignItems: 'center',
          flexDirection: 'row',
        },
        varContainer: {
          justifyContent: 'center',
        },
        varInner: {
          alignItems: 'center',
        },
        varSecondary: {
          marginTop: theme.spacing.xs,
          textAlign: 'center',
        },
        varTitle: {
          marginLeft: theme.spacing.xs,
        },
        visible: { opacity: 1 },
      }) as const,
    [theme],
  );

  const shouldShowPenaltyInfo = (() => {
    if (!isVar) return false;
    if (!nextEvent || nextEvent.type?.id !== 16) return false;
    const currentMinute = toMinuteNumber(event.minute);
    const nextMinute = toMinuteNumber(nextEvent.minute);
    if (currentMinute === null || nextMinute === null) return false;
    const diff = nextMinute - currentMinute;
    return diff >= 0 && diff <= 6;
  })();
  const penaltyParticipant =
    event.participant?.name?.trim() ?? String(event.participant_id ?? 'N/D');
  const varPlayerLabel = playerName || String(event.player_id ?? 'N/D');
  const varSecondaryLine =
    infoKey === 'foul'
      ? me(
          'var.goal_disallowed_foul',
          'Gol annullato per la squadra {{team}} per un fallo commesso da {{player}}',
          { team: penaltyParticipant, player: varPlayerLabel },
        )
      : infoKey === 'handball'
        ? me(
            'var.goal_disallowed_handball',
            'Gol annullato per la squadra {{team}} per un fallo di mano commesso da {{player}}',
            { team: penaltyParticipant, player: varPlayerLabel },
          )
        : infoKey === 'offside'
          ? me(
              'var.goal_disallowed_offside',
              'Gol annullato per la squadra {{team}} per fuorigioco di {{player}}',
              { team: penaltyParticipant, player: varPlayerLabel },
            )
          : shouldShowPenaltyInfo
            ? me('var.penalty_assigned', 'Rigore assegnato per {{team}}', {
                team: penaltyParticipant,
              })
            : null;

  const secondaryLine =
    isSub && !!relatedPlayerName ? relatedPlayerName : isVar ? varSecondaryLine : null;
  const varTitle = event.type?.name?.trim() || 'VAR';

  if (isVar) {
    return (
      <View style={[styles.container, styles.varContainer]}>
        <View style={styles.varInner}>
          <View style={styles.varMainRow}>
            <EventIcon typeId={event.type?.id ?? EVENT_TYPE.VAR} size="medium" />
            <Text style={[styles.name, styles.varTitle]} numberOfLines={1} ellipsizeMode="tail">
              {varTitle}
            </Text>
          </View>
          {secondaryLine ? (
            <Text
              style={[styles.related, styles.varSecondary]}
              numberOfLines={2}
              ellipsizeMode="tail"
            >
              {secondaryLine}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  // Render JSX
  return (
    <View style={styles.container}>
      {/* Home side */}
      <View style={[styles.side, styles.home, isHome ? styles.visible : styles.dimmed]}>
        {isHome && (
          <>
            <View style={styles.namesRight}>
              <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
                {playerName}
              </Text>
              {secondaryLine ? (
                <Text style={styles.related} numberOfLines={1} ellipsizeMode="tail">
                  {secondaryLine}
                </Text>
              ) : null}
            </View>
            <View style={styles.iconPillRight}>
              <EventIcon typeId={event.type?.id ?? 0} size="medium" />
            </View>
          </>
        )}
      </View>

      {/* Minute center */}
      <View style={styles.minuteCol}>
        {showMinute ? (
          <Text style={styles.minute} numberOfLines={1}>
            {formatEventMinuteLabel(event)}
          </Text>
        ) : null}
      </View>

      {/* Away side */}
      <View style={[styles.side, styles.away, isHome ? styles.dimmed : styles.visible]}>
        {!isHome && (
          <>
            <View style={styles.iconPillLeft}>
              <EventIcon typeId={event.type?.id ?? 0} size="medium" />
            </View>
            <View style={styles.namesLeft}>
              <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
                {playerName}
              </Text>
              {secondaryLine ? (
                <Text style={styles.related} numberOfLines={1} ellipsizeMode="tail">
                  {secondaryLine}
                </Text>
              ) : null}
            </View>
          </>
        )}
      </View>
    </View>
  );
}
// Esportazioni: EventRow è memoizzata per evitare re-render inutili nella lista eventi.
export const EventRow = memo(Row);
