// File: src/modules/team/formations/screens/IdealFormationsTabScreen.tsx
// Descrizione: Schermata thin per la tab Formazioni (header + campo + righe).
// Responsabilità: Gestire guard di feature flag, i18n header, invocare hook e comporre componenti.
// Utilizzo: <IdealFormationsTabScreen teamId={teamId} />

// Import librerie di base
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { isTeamFormationsEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { useTeamPerfOpen } from '@/modules/team/performance/useTeamPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { FormationField } from '../components/FormationField';
import { FormationSkeleton } from '../components/LoadingState';
import { PlayerDot } from '../components/PlayerDot';
import { useDebouncedLoading } from '../hooks/useDebouncedLoading';
import { useIdealFormation } from '../hooks/useIdealFormation';
import { useResponsiveDotSize } from '../hooks/useResponsiveDotSize';
import { registerTeamFormationsI18n, tf } from '../i18n/register';
import { withAlpha } from '../utils/color';
import { computeRowMeta, FORMATION_POSITION_CONFIG, getPositionPercent } from '../utils/formation';
import { getLineKey, LINE_KEYS, lineKeyToI18n, type LinePalette } from '../utils/line';

const LINE_FALLBACK: Record<string, string> = { gk: 'POR', def: 'DIF', mid: 'CEN', att: 'ATT' };

type Props = {
  teamId: string | number;
  competitionScope?: TeamCompetitionScope;
};

// Nome e ruolo: IdealFormationsTabScreen — schermata sottile che orchestra UI e fetch.
// Quando viene usata: nella tab Formazioni della sezione Team.
// Note tecniche: applica feature flag + branch per loading/error/empty.
export function IdealFormationsTabScreen({ teamId, competitionScope }: Props) {
  registerTeamFormationsI18n();
  const formationsEnabled = isTeamFormationsEnabled?.() ?? false;
  const theme = useAppTheme();
  const dotSize = Math.round(useResponsiveDotSize(36) * 1.18);
  const [fieldWidth, setFieldWidth] = useState(0);
  const linePalette: LinePalette = {
    GK: theme.colors.warning,
    DEF: theme.colors.info,
    MID: theme.colors.success,
    ATT: theme.colors.danger,
  };
  const styles = StyleSheet.create({
    chip: {
      backgroundColor: withAlpha(theme.colors.accent, 0.16),
      borderColor: withAlpha(theme.colors.accent, 0.4),
      borderRadius: theme.radius.md,
      borderWidth: 1,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    chipText: {
      color: theme.colors.accent,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
      letterSpacing: 1,
    },
    container: {
      backgroundColor: theme.colors.transparent,
      flexGrow: 1,
      padding: theme.spacing.lg,
    },
    header: {
      alignItems: 'flex-end',
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.md,
    },
    headerLeft: { flex: 1, marginRight: theme.spacing.sm },
    legend: {
      flexDirection: 'row',
      gap: theme.spacing.lg,
      justifyContent: 'center',
      marginTop: theme.spacing.md,
    },
    legendDot: { borderRadius: 5, height: 9, width: 9 },
    legendItem: { alignItems: 'center', flexDirection: 'row', gap: theme.spacing.xs },
    legendText: {
      color: theme.colors.textMuted,
      fontFamily: theme.fonts.semibold,
      fontSize: theme.fontSizes.xs,
      letterSpacing: 0.6,
    },
    playerSlot: {
      alignItems: 'center',
      position: 'absolute',
    },
    scroll: {
      backgroundColor: theme.colors.transparent,
      flex: 1,
    },
    subtitle: {
      color: theme.colors.textSecondary,
      fontSize: theme.fontSizes.sm,
      marginTop: 2,
    },
    title: {
      color: theme.colors.textPrimary,
      fontFamily: theme.fonts.bold,
      fontSize: theme.fontSizes.lg,
    },
  });
  // Effetti (useEffect)
  useEffect(() => {
    track('Team.Formations.Opened', { teamId });
  }, [teamId]);
  useEffect(() => {
    if (!formationsEnabled) {
      track('Team.Formations.Disabled', { teamId });
    }
  }, [formationsEnabled, teamId]);

  // Stato e variabili locali
  const { data, isLoading, isError, error, refetch } = useIdealFormation(
    teamId,
    competitionScope,
    formationsEnabled,
  );
  const calmLoading = useDebouncedLoading(isLoading, 200);
  const resolvedError = isError ? (error ?? new Error('generic')) : null;

  const handleFieldLayout = useCallback(
    (event: { nativeEvent: { layout: { width: number } } }) => {
      const nextWidth = event.nativeEvent.layout.width;
      if (nextWidth && nextWidth !== fieldWidth) {
        setFieldWidth(nextWidth);
      }
    },
    [fieldWidth],
  );

  const positionedPlayers = useMemo(() => {
    const players = data?.players ?? [];
    if (!players.length) return [];
    const meta = computeRowMeta(players);
    return players.map((player, index) => {
      const { top, left: fallbackLeft } = getPositionPercent(
        player.row,
        player.col,
        meta,
        FORMATION_POSITION_CONFIG,
      );
      const rowCols = meta.colsByRow[player.row] ?? [player.col];
      const rowSize = rowCols.length || 1;
      const colIndex = Math.max(0, rowCols.indexOf(player.col));
      let left = fallbackLeft;
      let labelWidth: number | undefined;
      if (fieldWidth > 0) {
        const gap = Math.max(0, (fieldWidth - rowSize * dotSize) / (rowSize + 1));
        const centerX = gap + dotSize / 2 + colIndex * (dotSize + gap);
        left = (centerX / fieldWidth) * 100;
        const slotWidth = dotSize + gap;
        labelWidth = Math.max(dotSize * 1.8, slotWidth * 0.95);
      }
      return {
        ...player,
        top,
        left,
        rowSize,
        labelWidth,
        lineKey: getLineKey(player.row, meta.rows),
        key: `${player.row}:${player.col}:${player.id}:${index}`,
      };
    });
  }, [data?.players, dotSize, fieldWidth]);
  const formationsPerf = useMemo(() => {
    const players = data?.players ?? [];
    const rowsCount = new Set(players.map((player) => player.row)).size;
    const status = !formationsEnabled
      ? 'disabled'
      : resolvedError
        ? 'error'
        : players.length === 0
          ? 'empty'
          : 'success';

    return {
      metrics: {
        formation: data?.formation || null,
        playersCount: players.length,
        rowsCount,
        scopeKey: competitionScope?.cacheKey ?? 'all:none',
      },
      status,
    } as const;
  }, [
    competitionScope?.cacheKey,
    data?.formation,
    data?.players,
    formationsEnabled,
    resolvedError,
  ]);

  useTeamPerfOpen({
    analyticsEvent: 'Team.Formations.Perf.Open',
    loading: formationsEnabled ? isLoading : false,
    metrics: formationsPerf.metrics,
    scope: 'team.formations',
    status: formationsPerf.status,
  });

  if (!formationsEnabled) {
    return (
      <AppEmptyState
        title={tf('empty.title', 'Formazione non disponibile')}
        subtitle={tf(
          'empty.hint',
          'Non sono ancora disponibili dati sufficienti per calcolare la formazione ideale. Riprova più tardi.',
        )}
        accessibilityLabel={tf('a11y.empty', 'Stato vuoto formazione')}
        testID="screen.team.formations.disabled"
      />
    );
  }

  // Caricamento calmo: evita flicker spinner <200ms
  if (calmLoading) {
    return (
      <View testID="screen.team.formations.loading">
        <FormationSkeleton />
      </View>
    );
  }
  if (isLoading && !calmLoading) return null; // nessun placeholder per caricamenti rapidissimi

  return (
    <QueryState
      isLoading={false}
      error={resolvedError}
      isEmpty={!isError && (!data || data.players.length === 0)}
      renderError={(err) => {
        const variant = (err as Error | undefined)?.message === 'timeout' ? 'timeout' : 'generic';
        const subtitle =
          variant === 'timeout'
            ? tf(
                'error.timeout',
                'La rete potrebbe essere lenta. Controlla la connessione e riprova.',
              )
            : tf(
                'error.hint',
                'Si è verificato un problema temporaneo. Controlla la connessione oppure riprova.',
              );
        return (
          <AppErrorState
            title={tf('error.title', 'Errore nel caricamento')}
            subtitle={subtitle}
            onRetry={() => refetch()}
            retryLabel={tf('retry', 'Riprova')}
            accessibilityLabel={tf('a11y.error', 'Errore formazione')}
            retryTestID="team.formations.error.retry"
            testID="screen.team.formations.error"
          />
        );
      }}
      renderEmpty={() => (
        <AppEmptyState
          title={tf('empty.title', 'Formazione non disponibile')}
          subtitle={tf(
            'empty.hint',
            'Non sono ancora disponibili dati sufficienti per calcolare la formazione ideale. Riprova più tardi.',
          )}
          accessibilityLabel={tf('a11y.empty', 'Stato vuoto formazione')}
          testID="screen.team.formations.empty"
        />
      )}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        testID="screen.team.formations"
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title} accessibilityRole="header">
              {tf('title', 'Formazione Ideale')}
            </Text>
            {data?.sampleMatches ? (
              <Text style={styles.subtitle}>
                {tf('sampleMatches', 'su {{count}} partite', { count: data.sampleMatches })}
              </Text>
            ) : null}
          </View>
          {data?.formation ? (
            <View style={styles.chip}>
              <Text style={styles.chipText}>{data.formation}</Text>
            </View>
          ) : null}
        </View>

        <FormationField onLayout={handleFieldLayout}>
          {positionedPlayers.map((player) => (
            <View
              key={player.key}
              style={[
                styles.playerSlot,
                {
                  left: `${player.left}%`,
                  top: `${player.top}%`,
                  transform: [{ translateX: -dotSize / 2 }, { translateY: -dotSize / 2 }],
                },
              ]}
            >
              <PlayerDot
                id={player.id}
                name={player.name}
                number={player.number}
                isPlaceholder={player.isPlaceholder}
                size={dotSize}
                rowSize={player.rowSize}
                isCaptain={player.isCaptain}
                labelWidth={player.labelWidth}
                photo={player.photo}
                accentColor={linePalette[player.lineKey]}
              />
            </View>
          ))}
        </FormationField>

        <View style={styles.legend}>
          {LINE_KEYS.map((key) => {
            const i18nKey = lineKeyToI18n(key);
            return (
              <View key={key} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: linePalette[key] }]} />
                <Text style={styles.legendText}>
                  {tf(`lines.${i18nKey}`, LINE_FALLBACK[i18nKey] ?? '')}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </QueryState>
  );
}
