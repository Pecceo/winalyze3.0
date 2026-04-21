/* eslint-disable react-native/no-unused-styles */
import { useRouter } from 'expo-router';
import { ArrowUpRight, CircleAlert, ShieldCheck } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { hw } from '../i18n/register';
import {
  formatWinAiDateTime,
  formatWinAiOdds,
  formatWinAiPercent,
  resolveWinAiFixtureLabel,
  resolveWinAiMarketLabel,
  resolveWinAiSelectionBaseLabel,
} from '../services/display';
import type { WinAiSchedinaKind, WinAiSchedinaTicket, WinAiValuebetRow } from '../services/schemas';

import { WinAiBetTerms } from './WinAiBetTerms';

type SchedinaPanelProps = {
  candidatesCount: number;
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

function SchedinaLegRow({
  index,
  row,
}: {
  index: number;
  row: WinAiValuebetRow;
}): React.ReactElement {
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
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 5,
        },
        fixtureRow: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          justifyContent: 'space-between',
        },
        fixtureText: {
          flex: 1,
          minWidth: 0,
        },
        index: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          height: 26,
          justifyContent: 'center',
          width: 26,
        },
        odd: {
          color: theme.colors.accent,
        },
        row: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          minWidth: 0,
          paddingVertical: theme.spacing.sm,
        },
      }),
    [theme],
  );

  return (
    <View style={styles.row}>
      <View style={styles.index}>
        <AppText variant="caption">{index + 1}</AppText>
      </View>

      <View style={styles.copy}>
        <View style={styles.fixtureRow}>
          <View style={styles.fixtureText}>
            <AppText numberOfLines={1} variant="label">
              {resolveWinAiFixtureLabel(row)}
            </AppText>
            <AppText numberOfLines={1} variant="caption">
              {formatWinAiDateTime(row.kickoffAt ?? row.createdAt)}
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
        badge: {
          alignItems: 'center',
          backgroundColor: isReady ? theme.colors.accentSoft : theme.colors.surfaceAlt,
          borderRadius: theme.borderRadii.pill,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 4,
        },
        card: {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.md,
          padding: theme.spacing.lg,
        },
        header: {
          alignItems: 'flex-start',
          flexDirection: 'row',
          gap: theme.spacing.md,
          justifyContent: 'space-between',
        },
        legs: {
          borderTopColor: theme.colors.border,
          borderTopWidth: 1,
          gap: theme.spacing.xs,
          paddingTop: theme.spacing.xs,
        },
        metric: {
          flex: 1,
          minWidth: 92,
        },
        metrics: {
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: theme.spacing.sm,
        },
        title: {
          flex: 1,
          gap: theme.spacing.xs,
          minWidth: 0,
        },
      }),
    [isReady, theme],
  );

  const statusColor = isReady ? theme.colors.success : theme.colors.warning;
  const StatusIcon = isReady ? ShieldCheck : CircleAlert;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.title}>
          <AppText variant="sectionTitle">{resolveSchedinaKindLabel(ticket.kind)}</AppText>
          <AppText variant="caption">
            {hw('schedina.legs.count', '{{current}}/{{required}} selezioni', {
              current: ticket.legs.length,
              required: ticket.requiredLegs,
            })}
          </AppText>
        </View>

        <View style={styles.badge}>
          <StatusIcon color={statusColor} size={15} />
          <AppText variant="caption" style={{ color: statusColor }}>
            {isReady
              ? hw('schedina.status.ready', 'Pronta')
              : hw('schedina.status.insufficient', 'Parziale')}
          </AppText>
        </View>
      </View>

      <View style={styles.metrics}>
        <View style={styles.metric}>
          <AppText variant="caption">{hw('schedina.metric.combinedOdd', 'Quota')}</AppText>
          <AppText variant="label">{formatWinAiOdds(ticket.combinedOdd)}</AppText>
        </View>
        <View style={styles.metric}>
          <AppText variant="caption">{hw('schedina.metric.probability', 'Stima')}</AppText>
          <AppText variant="label">{formatWinAiPercent(ticket.ticketProbability)}</AppText>
        </View>
        <View style={styles.metric}>
          <AppText variant="caption">{hw('schedina.metric.quality', 'Qualità')}</AppText>
          <AppText variant="label">{formatWinAiPercent(ticket.qualityScore)}</AppText>
        </View>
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
        {ticket.legs.map((row, index) => (
          <SchedinaLegRow key={row.id} index={index} row={row} />
        ))}
      </View>
    </View>
  );
}

export function SchedinaPanel({
  candidatesCount,
  errorMessage = null,
  loading = false,
  tickets,
}: SchedinaPanelProps): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        intro: {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.xl,
          borderWidth: 1,
          gap: theme.spacing.xs,
          padding: theme.spacing.lg,
        },
        stack: {
          gap: theme.spacing.md,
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
      <View style={styles.intro}>
        <AppText variant="sectionTitle">{hw('schedina.title', 'Schedina WinAI')}</AppText>
        <AppText variant="caption">
          {hw(
            'schedina.subtitle',
            'Selezione quality-first dalle migliori valuebet disponibili: zero riuso della stessa pick e profili calibrati per rischio crescente.',
          )}
        </AppText>
        <AppText variant="caption">
          {hw('schedina.candidates', '{{count}} candidate analizzate', { count: candidatesCount })}
        </AppText>
      </View>

      {tickets.map((ticket) => (
        <SchedinaTicketCard key={ticket.kind} ticket={ticket} />
      ))}
    </View>
  );
}
