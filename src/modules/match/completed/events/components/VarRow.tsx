// File: src/modules/match/completed/events/components/VarRow.tsx
// Descrizione: Riga evento dedicata per eventi VAR nella lista eventi di un match completato.
// Responsabilità: Mostrare minuto, icona VAR e label localizzata per l'evento VAR.
// Utilizzo: Usata dalla lista eventi quando l'evento ha type VAR.

// Import librerie di base
import React, { memo, useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import { me } from '../i18n/register';
import type { RawEvent } from '../types';
import { EVENT_TYPE, formatMinuteLabel } from '../utils/events';

import { EventIcon } from './EventIconAdapter';

// Nome e ruolo: VarRow — riga specializzata per eventi di tipo VAR.
// Quando viene usata: per ogni evento con type.id === EVENT_TYPE.VAR.
// Note tecniche: restituisce null se l'evento non è VAR, per evitare render non necessari.
interface Props {
  event: RawEvent;
}

function Row({ event }: Props) {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      ({
        container: {
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'center',
          paddingVertical: theme.spacing.sm,
          width: '100%',
        },
        label: {
          color: theme.colors.info,
          fontFamily: theme.textVariants.label.fontFamily,
          fontSize: theme.fontSizes.sm,
          marginLeft: theme.spacing.sm,
        },
        minute: {
          color: theme.colors.textPrimary,
          fontFamily: theme.textVariants.label.fontFamily,
          marginRight: theme.spacing.xs,
        },
      }) as const,
    [theme],
  );
  // Stato e variabili locali (derivati dall'evento)
  if (event?.type?.id !== EVENT_TYPE.VAR) return null;
  return (
    <View style={styles.container}>
      <Text style={styles.minute}>{formatMinuteLabel(event.minute)}</Text>
      <EventIcon typeId={EVENT_TYPE.VAR} size="medium" />
      <Text style={styles.label}>{me('var.label', 'VAR')}</Text>
    </View>
  );
}
// Esportazioni: VarRow è memoizzata per ridurre i re-render nella lista eventi.
export const VarRow = memo(Row);
