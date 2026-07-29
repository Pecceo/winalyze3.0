// File: src/modules/match/upcoming/headtohead/components/MeetingRow.tsx
// Descrizione: Riga di una sfida nella lista, con dati dipendenti dalla famiglia di mercato.
// Responsabilità: Mostrare data, competizione, dati di riga e indicatore di rilevanza. Nessuna logica.
// Utilizzo: Renderizzata dalla lista sfide di entrambe le views.

import React, { useMemo } from 'react';
import { Text, View } from 'react-native';

import { useAppTheme } from '@/core/theme';

import type { ConstantFamily } from '../types/constants';
import type { OrientedMeeting } from '../utils/orient';

export type MeetingRowProps = {
  meeting: OrientedMeeting;
  family: ConstantFamily;
};

const shortDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()}/${date.getMonth() + 1}/${String(date.getFullYear()).slice(2)}`;
};

const dash = (value: number | null): string => (value === null ? '—' : String(value));

export function MeetingRow({ meeting, family }: MeetingRowProps) {
  const theme = useAppTheme();

  const styles = useMemo(
    () =>
      ({
        root: {
          alignItems: 'center',
          borderBottomColor: theme.colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          paddingVertical: theme.spacing.sm,
        },
        left: { flex: 1 },
        date: { color: theme.colors.textSecondary },
        competition: { color: theme.colors.textMuted },
        right: { alignItems: 'flex-end' },
        value: { color: theme.colors.textPrimary },
        relevance: { color: theme.colors.textMuted },
      }) as const,
    [theme],
  );

  const primary =
    family === 'classic'
      ? `${meeting.goalsFor}-${meeting.goalsAgainst}`
      : `${dash(meeting.cornersFor)}-${dash(meeting.cornersAgainst)}`;

  const secondary =
    family === 'classic'
      ? meeting.htFor === null || meeting.htAgainst === null
        ? ''
        : `(${meeting.htFor}-${meeting.htAgainst})`
      : `${dash(meeting.shotsOnTargetFor)}-${dash(meeting.shotsOnTargetAgainst)} · ${dash(
          meeting.cardsTotal,
        )}`;

  return (
    <View style={styles.root} testID={`headtohead.meeting.${meeting.fixtureId}`}>
      <View style={styles.left}>
        <Text style={styles.date}>{shortDate(meeting.date)}</Text>
        <Text style={styles.competition} numberOfLines={1}>
          {meeting.leagueName ?? ''}
        </Text>
      </View>
      <View style={styles.right}>
        <Text style={styles.value}>{`${primary} ${secondary}`.trim()}</Text>
        {meeting.continuity !== null ? (
          <Text
            style={styles.relevance}
            testID={`headtohead.meeting.relevance.${meeting.fixtureId}`}
          >
            {`${Math.round(meeting.continuity * 100)}%`}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
