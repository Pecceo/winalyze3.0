/* eslint-disable react-native/no-unused-styles */
import { useRouter } from 'expo-router';
import { ArrowUpRight } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { hw } from '../i18n/register';
import {
  formatWinAiDateTime,
  formatWinAiOdds,
  resolveWinAiFixtureLabel,
  resolveWinAiMarketLabel,
  resolveWinAiSelectionBaseLabel,
} from '../services/display';
import type { WinAiSchedinaKind, WinAiSchedinaTicket, WinAiValuebetRow } from '../services/schemas';

import { WinAiBetTerms } from './WinAiBetTerms';

type SchedinaPanelProps = {
  errorMessage?: string | null;
  loading?: boolean;
  tickets: WinAiSchedinaTicket[];
};

function resolveSchedinaKindLabel(kind: WinAiSchedinaKind): string {
  if (kind === 'singola') return hw('schedina.kind.singola', 'Singola');
  if (kind === 'doppia') return hw('schedina.kind.doppia', 'Doppia');
  if (kind === 'tris') return hw('schedina.kind.tris', 'Tris');
  if (kind === 'poker') return hw('schedina.kind.poker', 'Poker');
  if (kind === 'multipla') return hw('schedina.kind.multipla', 'Multipla');
  return hw('schedina.kind.bomba', 'Bomba');
}

function resolveSchedinaKindTitle(kind: WinAiSchedinaKind): string {
  if (kind === 'singola') return `🎯 ${resolveSchedinaKindLabel(kind)}`;
  if (kind === 'doppia') return `♊ ${resolveSchedinaKindLabel(kind)}`;
  if (kind === 'tris') return `🔱 ${resolveSchedinaKindLabel(kind)}`;
  if (kind === 'poker') return `🍀 ${resolveSchedinaKindLabel(kind)}`;
  if (kind === 'multipla') return `🔗 ${resolveSchedinaKindLabel(kind)}`;
  return `💥 ${resolveSchedinaKindLabel(kind)}`;
}

function SchedinaLegRow({ row }: { row: WinAiValuebetRow }): React.ReactElement {
  const router = useRouter();
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        copy: {
          flex: 1,
          gap: 3,
          minWidth: 0,
        },
        cta: {
          alignItems: 'center',
          alignSelf: 'flex-start',
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        date: {
          color: theme.colors.textMuted,
        },
        fixtureRow: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
        },
        fixtureText: {
          flex: 1,
          minWidth: 0,
        },
        odd: {
          color: theme.colors.accent,
          minWidth: 44,
          textAlign: 'right',
        },
        row: {
          gap: 4,
          minWidth: 0,
          paddingVertical: theme.spacing.xs,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <AppText numberOfLines={1} variant="caption" style={styles.date}>
          {formatWinAiDateTime(row.kickoffAt ?? row.createdAt)}
        </AppText>

        <View style={styles.fixtureRow}>
          <View style={styles.fixtureText}>
            <AppText numberOfLines={2} variant="label">
              {resolveWinAiFixtureLabel(row)}
            </AppText>
          </View>
          <AppText variant="label" style={styles.odd}>
            {formatWinAiOdds(row.odd)}
          </AppText>
        </View>

        <WinAiBetTerms
          market={resolveWinAiMarketLabel(row)}
          selection={resolveWinAiSelectionBaseLabel(row.selectionKey)}
          total={row.total}
        />

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push(`/match/${row.fixtureId}`)}
          style={styles.cta}
        >
          <AppText variant="caption">{hw('schedina.openMatchCta', 'Vai alla partita')}</AppText>
          <ArrowUpRight size={13} color={theme.colors.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
}

function SchedinaTicketCard({ ticket }: { ticket: WinAiSchedinaTicket }): React.ReactElement {
  const theme = useAppTheme();
  const isReady = ticket.status === 'ready';
  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.lg,
          borderWidth: 1,
          gap: theme.spacing.sm,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.sm,
        },
        header: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
        },
        legs: {
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          gap: 2,
          paddingTop: theme.spacing.xs,
        },
        odd: {
          color: theme.colors.accent,
          fontSize: 20,
          lineHeight: 24,
          minWidth: 64,
          textAlign: 'right',
        },
        title: {
          flex: 1,
          minWidth: 0,
        },
      }),
    [isReady, theme],
  );

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.title}>
          <AppText numberOfLines={1} variant="sectionTitle">
            {resolveSchedinaKindTitle(ticket.kind)}
          </AppText>
        </View>

        <AppText variant="label" style={styles.odd}>
          {formatWinAiOdds(ticket.combinedOdd)}
        </AppText>
      </View>

      {!isReady ? (
        <AppText variant="caption">
          {hw(
            'schedina.insufficient',
            'Non ci sono abbastanza valuebet indipendenti con qualità sufficiente per completare questo profilo.',
          )}
        </AppText>
      ) : null}

      <View style={styles.legs}>
        {ticket.legs.map((row) => (
          <SchedinaLegRow key={row.id} row={row} />
        ))}
      </View>
    </View>
  );
}

export function SchedinaPanel({
  errorMessage = null,
  loading = false,
  tickets,
}: SchedinaPanelProps): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        stack: {
          gap: theme.spacing.sm,
        },
      }),
    [theme],
  );

  if (errorMessage && tickets.length === 0) {
    return (
      <AppErrorState
        title={hw('schedina.error.title', 'Schedina non disponibile')}
        subtitle={errorMessage}
      />
    );
  }

  if (!loading && tickets.length === 0) {
    return (
      <AppEmptyState
        title={hw('schedina.empty.title', 'Nessuna schedina pronta')}
        subtitle={hw(
          'schedina.empty.subtitle',
          'Servono più valuebet indipendenti per costruire profili di qualità.',
        )}
      />
    );
  }

  return (
    <View style={styles.stack}>
      {tickets.map((ticket) => (
        <SchedinaTicketCard key={ticket.kind} ticket={ticket} />
      ))}
    </View>
  );
}
