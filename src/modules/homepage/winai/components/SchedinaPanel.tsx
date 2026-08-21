/* eslint-disable react-native/no-unused-styles, react-native/no-raw-text */
import { useRouter } from 'expo-router';
import { ChevronRight, Layers } from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text as AppText, useAppTheme } from '@/core/theme';
import { matchDetailHref } from '@/shared/navigation/detailRoutes';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';

import { WINAI_SCHEDINA_STAKE } from '../constants';
import { hw } from '../i18n/register';
import {
  formatWinAiCompact,
  formatWinAiOdds,
  formatWinAiPercent,
  resolveWinAiFixtureLabel,
  resolveWinAiPickLabel,
} from '../services/display';
import type { WinAiSchedinaKind, WinAiSchedinaTicket, WinAiValuebetRow } from '../services/schemas';
import { withAlpha } from '../utils/color';
import {
  resolveWinAiSchedinaRiskColor,
  resolveWinAiSchedinaRiskKey,
  resolveWinAiSchedinaRiskStep,
  WINAI_SCHEDINA_RISK_STEPS,
} from '../utils/schedina';

type AppThemeShape = ReturnType<typeof useAppTheme>;

type SchedinaPanelProps = {
  candidatesCount?: number;
  errorMessage?: string | null;
  loading?: boolean;
  tickets: WinAiSchedinaTicket[];
};

const KIND_FALLBACK: Record<WinAiSchedinaKind, string> = {
  singola: 'Singola',
  doppia: 'Doppia',
  tris: 'Tris',
  poker: 'Poker',
  multipla: 'Multipla',
  bomba: 'Bomba',
};

const RISK_FALLBACK: Record<WinAiSchedinaKind, string> = {
  singola: 'La più sicura',
  doppia: 'Solida',
  tris: 'Equilibrata',
  poker: 'Ambiziosa',
  multipla: 'Audace',
  bomba: 'Colpo grosso',
};

function resolveKindLabel(kind: WinAiSchedinaKind): string {
  return hw(`schedina.kind.${kind}`, KIND_FALLBACK[kind]);
}

function resolveRiskLabel(kind: WinAiSchedinaKind): string {
  return hw(resolveWinAiSchedinaRiskKey(kind), RISK_FALLBACK[kind]);
}

function RiskTrack({ step, color }: { step: number; color: string }): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        segment: {
          backgroundColor: theme.colors.borderStrong,
          borderRadius: 2,
          height: 4,
          width: 14,
        },
        track: { flexDirection: 'row', gap: 3 },
      }),
    [theme],
  );

  return (
    <View style={styles.track}>
      {Array.from({ length: WINAI_SCHEDINA_RISK_STEPS }).map((_, index) => (
        <View
          key={`seg-${index}`}
          style={[styles.segment, index < step ? { backgroundColor: color } : null]}
        />
      ))}
    </View>
  );
}

function StatCell({ label, value }: { label: string; value: string }): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        cell: {
          alignItems: 'center',
          backgroundColor: theme.colors.surfaceAlt,
          borderRadius: theme.borderRadii.sm,
          flex: 1,
          gap: 3,
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
        },
        label: {
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.semibold,
          fontSize: 11,
          letterSpacing: 0.4,
          textTransform: 'uppercase',
        },
        value: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.lg },
      }),
    [theme],
  );

  return (
    <View style={styles.cell}>
      <AppText style={styles.label}>{label}</AppText>
      <AppText style={styles.value}>{value}</AppText>
    </View>
  );
}

function SchedinaLegRow({ row }: { row: WinAiValuebetRow }): React.ReactElement {
  const router = useRouter();
  const theme = useAppTheme();
  const pick = resolveWinAiPickLabel(row);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        context: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular },
        copy: { flex: 1, gap: 2, minWidth: 0 },
        headline: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.semibold,
          fontSize: theme.fontSizes.sm,
        },
        odd: {
          color: theme.colors.accent,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.md,
        },
        row: {
          alignItems: 'center',
          flexDirection: 'row',
          gap: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
        },
        teams: { color: theme.colors.textSecondary },
      }),
    [theme],
  );

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(matchDetailHref(row.fixtureId))}
      style={styles.row}
    >
      <View style={styles.copy}>
        <AppText numberOfLines={1} style={styles.headline}>
          {pick.headline}
          <AppText style={styles.context}>{`  ·  ${pick.context}`}</AppText>
        </AppText>
        <AppText numberOfLines={1} variant="caption" style={styles.teams}>
          {resolveWinAiFixtureLabel(row)}
        </AppText>
      </View>
      <AppText style={styles.odd}>{formatWinAiOdds(row.odd)}</AppText>
      <ChevronRight size={16} color={theme.colors.textMuted} />
    </Pressable>
  );
}

function SchedinaTicketCard({ ticket }: { ticket: WinAiSchedinaTicket }): React.ReactElement {
  const theme = useAppTheme();
  const isReady = ticket.status === 'ready';
  const riskColor = resolveWinAiSchedinaRiskColor(ticket.kind);
  const riskStep = resolveWinAiSchedinaRiskStep(ticket.kind);
  const badgeColor = isReady ? riskColor : theme.colors.textMuted;
  const win =
    ticket.combinedOdd !== null
      ? formatWinAiCompact(ticket.combinedOdd * WINAI_SCHEDINA_STAKE, 2)
      : '-';

  const styles = useMemo(() => buildTicketStyles(theme), [theme]);

  return (
    <View style={[styles.card, !isReady && styles.cardMuted]}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: withAlpha(badgeColor, 0.16) }]}>
          <AppText style={[styles.badgeText, { color: badgeColor }]}>
            {String(ticket.requiredLegs)}
          </AppText>
        </View>
        <View style={styles.headerCopy}>
          <AppText numberOfLines={1} style={isReady ? styles.name : styles.nameMuted}>
            {resolveKindLabel(ticket.kind)}
          </AppText>
          <AppText numberOfLines={1} variant="caption" style={styles.descriptor}>
            {isReady
              ? resolveRiskLabel(ticket.kind)
              : hw('schedina.unavailable', 'Non ancora disponibile')}
          </AppText>
        </View>
        {isReady ? <RiskTrack step={riskStep} color={riskColor} /> : null}
      </View>

      {isReady ? (
        <>
          <View style={styles.stats}>
            <StatCell
              label={hw('schedina.stat.odd', 'Quota')}
              value={formatWinAiOdds(ticket.combinedOdd)}
            />
            <StatCell label={hw('schedina.stat.win', 'Vincita')} value={win} />
            <StatCell
              label={hw('schedina.stat.chance', 'Stima')}
              value={formatWinAiPercent(ticket.ticketProbability)}
            />
          </View>
          <View style={styles.legs}>
            {ticket.legs.map((row) => (
              <SchedinaLegRow key={row.id} row={row} />
            ))}
          </View>
        </>
      ) : (
        <AppText variant="caption" style={styles.insufficient}>
          {hw(
            'schedina.insufficient',
            'Non ci sono abbastanza partite indipendenti per comporre questa combinazione.',
          )}
        </AppText>
      )}
    </View>
  );
}

function buildTicketStyles(theme: AppThemeShape) {
  return StyleSheet.create({
    badge: {
      alignItems: 'center',
      borderRadius: theme.borderRadii.sm,
      height: 32,
      justifyContent: 'center',
      width: 32,
    },
    badgeText: { fontFamily: theme.fonts.bold, fontSize: theme.fontSizes.md },
    card: {
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.border,
      borderRadius: theme.borderRadii.md,
      borderWidth: 1,
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
    },
    cardMuted: {
      backgroundColor: withAlpha(theme.colors.surface, 0.5),
      borderStyle: 'dashed',
      borderWidth: 1,
      gap: theme.spacing.sm,
    },
    descriptor: { color: theme.colors.textMuted },
    header: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm },
    headerCopy: { flex: 1, gap: 2, minWidth: 0 },
    insufficient: { color: theme.colors.textMuted },
    legs: {
      borderTopColor: theme.colors.border,
      borderTopWidth: 1,
      paddingTop: theme.spacing.xs,
    },
    name: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
    nameMuted: {
      color: theme.colors.textSecondary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
    stats: { flexDirection: 'row', gap: theme.spacing.sm },
  });
}

function SchedinaIntro({ candidatesCount }: { candidatesCount: number }): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        pool: {
          alignItems: 'center',
          alignSelf: 'flex-start',
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.borderRadii.pill,
          borderWidth: 1,
          flexDirection: 'row',
          gap: theme.spacing.xs,
          marginTop: theme.spacing.sm,
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: 5,
        },
        poolText: { color: theme.colors.textSecondary },
        stakeNote: { color: theme.colors.textMuted, marginTop: theme.spacing.xs },
        subtitle: { color: theme.colors.textSecondary, marginTop: theme.spacing.xs },
        title: {
          color: theme.colors.textPrimary,
          fontFamily: theme.fonts.bold,
          fontSize: theme.fontSizes.xl,
        },
        wrap: { gap: 2 },
      }),
    [theme],
  );

  return (
    <View style={styles.wrap}>
      <AppText style={styles.title}>
        {hw('schedina.intro.title', 'La tua schedina, già pronta')}
      </AppText>
      <AppText variant="body" style={styles.subtitle}>
        {hw(
          'schedina.intro.subtitle',
          'Le migliori combinazioni scelte per te: dalla singola più sicura alla bomba.',
        )}
      </AppText>
      {candidatesCount > 0 ? (
        <View style={styles.pool}>
          <Layers size={13} color={theme.colors.accent} />
          <AppText variant="caption" style={styles.poolText}>
            {hw('schedina.pool', 'costruite da {{count}} valuebet', { count: candidatesCount })}
          </AppText>
        </View>
      ) : null}
      <AppText variant="caption" style={styles.stakeNote}>
        {hw('schedina.stakeNote', 'Vincita calcolata su una puntata di {{stake}}.', {
          stake: WINAI_SCHEDINA_STAKE,
        })}
      </AppText>
    </View>
  );
}

export function SchedinaPanel({
  candidatesCount = 0,
  errorMessage = null,
  loading = false,
  tickets,
}: SchedinaPanelProps): React.ReactElement {
  const theme = useAppTheme();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        stack: { gap: theme.spacing.md },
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
      <SchedinaIntro candidatesCount={candidatesCount} />
      {tickets.map((ticket) => (
        <SchedinaTicketCard key={ticket.kind} ticket={ticket} />
      ))}
    </View>
  );
}
