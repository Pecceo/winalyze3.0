// File: src/modules/match/completed/events/components/EventRow.tsx
// Descrizione: Riga evento per la lista eventi di un match completato.
// Responsabilità: Mostrare minuto, giocatore coinvolto e icona evento, gestendo allineamento casa/trasferta.
// Utilizzo: Renderizzata dalla MatchEventsTabScreen all'interno della SectionList degli eventi.

// Import librerie di base
import React, { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { formatPlayerName } from '@/shared/utils/format';

import { colors, spacing, sizes, radius } from '../constants/ui';
import type { RawEvent } from '../types';
import { EVENT_TYPE, formatMinuteLabel, isHomeTeamEvent } from '../utils/events';

import { EventIcon } from './EventIconAdapter';

// Nome e ruolo: EventRow — componente di riga per un singolo evento del match.
// Quando viene usata: all'interno della lista eventi della tab "Events" di un match completato.
// Note tecniche: logica di allineamento home/away e own-goal delegata a isHomeTeamEvent e costanti EVENT_TYPE.
interface Props {
  event: RawEvent;
  homeTeamId: string | number;
}

function Row({ event, homeTeamId }: Props) {
  // Stato e variabili locali
  const isVar = event.type?.id === EVENT_TYPE.VAR;
  const isSub = event.type?.id === EVENT_TYPE.SUBSTITUTION;
  const isHome = isHomeTeamEvent(event, homeTeamId);

  const playerName = event.player?.display_name
    ? formatPlayerName(event.player.display_name)
    : event.player?.name ?? '';
  const relatedPlayerName = event.related_player?.display_name
    ? formatPlayerName(event.related_player.display_name)
    : event.related_player?.name ?? '';

  // VAR is rendered via VarRow
  if (isVar) return null;

  // Render JSX
  return (
    <View style={styles.container}>
      {/* Home side */}
      <View style={[styles.side, styles.home, isHome ? styles.visible : styles.dimmed]}>
        {isHome && (
          <>
            <View style={styles.namesRight}>
              <Text style={styles.name}>{playerName}</Text>
              {isSub && !!relatedPlayerName && (
                <Text style={styles.related}>{relatedPlayerName}</Text>
              )}
            </View>
            <View style={styles.iconPillRight}>
              <EventIcon typeId={event.type?.id ?? 0} size="medium" />
            </View>
          </>
        )}
      </View>

      {/* Minute center */}
      <View style={styles.minuteCol}>
        <Text style={styles.minute}>{formatMinuteLabel(event.minute)}</Text>
      </View>

      {/* Away side */}
      <View style={[styles.side, styles.away, isHome ? styles.dimmed : styles.visible]}>
        {!isHome && (
          <>
            <View style={styles.iconPillLeft}>
              <EventIcon typeId={event.type?.id ?? 0} size="medium" />
            </View>
            <View style={styles.namesLeft}>
              <Text style={styles.name}>{playerName}</Text>
              {isSub && !!relatedPlayerName && (
                <Text style={styles.related}>{relatedPlayerName}</Text>
              )}
            </View>
          </>
        )}
      </View>
    </View>
  );
}
// Esportazioni: EventRow è memoizzata per evitare re-render inutili nella lista eventi.
export const EventRow = memo(Row);

const styles = StyleSheet.create({
  away: {
    justifyContent: 'flex-start',
    paddingLeft: spacing.lg,
  },
  container: {
    alignItems: 'center',
    flexDirection: 'row',
    paddingVertical: spacing.md,
  },
  dimmed: { opacity: 0.3 },
  home: {
    justifyContent: 'flex-end',
    paddingRight: spacing.lg,
  },
  iconPillLeft: {
    borderRadius: radius.sm,
    marginRight: spacing.sm,
    paddingHorizontal: spacing.xs + spacing.xs, // 8 via tokens
    paddingVertical: radius.xs, // 2 via tokens
  },
  iconPillRight: {
    borderRadius: radius.sm,
    marginLeft: spacing.sm,
    paddingHorizontal: spacing.xs + spacing.xs, // 8 via tokens
    paddingVertical: radius.xs, // 2 via tokens
  },
  minute: {
    color: colors.text,
    fontWeight: 'bold',
  },
  minuteCol: {
    alignItems: 'center',
    width: sizes.minuteCol,
  },
  name: {
    color: colors.text,
    fontWeight: '500',
  },
  namesLeft: {
    alignItems: 'flex-start',
  },
  namesRight: {
    alignItems: 'flex-end',
  },
  related: {
    color: colors.subText,
    fontSize: 12,
  },
  side: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
  },
  visible: { opacity: 1 },
});
