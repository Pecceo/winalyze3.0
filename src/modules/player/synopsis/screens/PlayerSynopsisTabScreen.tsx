// File: src/modules/player/synopsis/screens/PlayerSynopsisTabScreen.tsx
// Descrizione: Schermata della tab “Panoramica” del giocatore (player/synopsis).
// Responsabilità: Orchestrare fetching (usePlayerSynopsis), validare parametri, comporre UI (cards, superpoteri, campo posizioni, pro/contro).
// Utilizzo: Invocata dalla route thin in app/ (tab Player), sostituisce solo la tab Panoramica mantenendo header/tabs legacy.

// Import librerie di base
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useMemo } from 'react';
import { ScrollView, View, StyleSheet, Text } from 'react-native';
import { z } from 'zod';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isPlayerSynopsisEnabled } from '@/core/flags';
import { t } from '@/core/i18n';
import { logger } from '@/core/logger/logger';
import { useAppTheme } from '@/core/theme';
import type { PlayerCompetitionScope } from '@/modules/player/common/competitionScope';
import { usePlayerPerfOpen } from '@/modules/player/performance/usePlayerPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
// import { LoadingState } from '../components/LoadingState';
import { PositionRatingsField, type PositionAverages } from '../components/PositionRatingsField';
import { PositionRatingsFieldSkeleton } from '../components/PositionRatingsFieldSkeleton';
import { ProsCons } from '../components/ProsCons';
import { SeasonSummaryCard } from '../components/SeasonSummaryCard';
import { StatsCards, type StatCard } from '../components/StatsCards';
import { StatsCardsSkeleton } from '../components/StatsCardsSkeleton';
import { SuperpowersList } from '../components/SuperpowersList';
import { usePlayerSynopsis } from '../hooks/usePlayerSynopsis';
import { psy, registerPlayerSynopsisI18n } from '../i18n/register';
import { getPlayerSynopsisSummary } from '../services/getPlayerSynopsisSummary';
import { getSuperpowers } from '../services/getSuperpowers';
import { queryKeys } from '../services/queryKeys';

// Schema Zod per validare i parametri della screen (guard locale)
const ParamsSchema = z.object({
  // accettiamo id numerico come stringa (coercion) e richiediamo positivo
  playerId: z.union([
    z.string().regex(/^\d+$/, 'numeric-string'),
    z.coerce.number().int().positive(),
  ]),
  playerPositionName: z.string().optional(),
});

export function PlayerSynopsisTabScreen({
  playerId,
  playerPositionName,
  competitionScope,
}: {
  playerId: string;
  playerPositionName?: string;
  competitionScope?: PlayerCompetitionScope;
}) {
  const theme = useAppTheme();
  registerPlayerSynopsisI18n();
  // Stato e variabili locali — Feature flag
  if (!isPlayerSynopsisEnabled()) {
    track('Player.Synopsis.Disabled');
    return (
      <AppEmptyState
        title={psy('empty.disabled', 'Funzione non disponibile')}
        testID="screen.player.synopsis.disabled"
      />
    );
  }

  // Route guard/param validation (locale alla screen)
  const parsed = ParamsSchema.safeParse({ playerId, playerPositionName });
  if (!parsed.success) {
    logger.warn('PlayerSynopsisTabScreen: invalid params', { issues: parsed.error.issues });
    track('Player.Synopsis.InvalidParams');
    return (
      <AppEmptyState
        title={psy('empty.generic', 'Nessun elemento disponibile.')}
        testID="screen.player.synopsis.invalid"
      />
    );
  }

  const normalizedPlayerId = String(parsed.data.playerId);
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';

  // Stato: data fetching orchestrato dall’hook del modulo
  const { overview, generalStats, seasonStats, ratings, superpowers, prosCons, loading, error } =
    usePlayerSynopsis(normalizedPlayerId, parsed.data.playerPositionName, competitionScope);
  const hasOverviewData = Array.isArray(overview.data)
    ? overview.data.length > 0
    : Boolean(overview.data);
  const superpowersEnabled = competitionScope ? competitionScope.mode === 'single' : true;

  // Prefetch: quando la screen si monta, anticipa i blocchi realmente usati dalla screen.
  const queryClient = useQueryClient();
  useEffect(() => {
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    if (!hasOverviewData || !seasonStats.data) {
      void (async () => {
        const id = normalizedPlayerId;
        queryClient.prefetchQuery({
          queryFn: ({ signal }) => getPlayerSynopsisSummary(id, competitionScope, signal),
          queryKey: queryKeys.summary(id, scopeKey),
        });
        if (superpowersEnabled) {
          queryClient.prefetchQuery({
            queryFn: ({ signal }) => getSuperpowers(id, competitionScope, signal),
            queryKey: queryKeys.superpowers(id, scopeKey),
          });
        }
      })();
    }
  }, [
    normalizedPlayerId,
    scopeKey,
    superpowersEnabled,
    queryClient,
    hasOverviewData,
    seasonStats.data,
    competitionScope,
  ]);

  const isError = Boolean(error);
  const isEmpty = !hasOverviewData && !seasonStats.data;

  // Render: stati globali gestiti da QueryState

  // Derivati UI
  // overview.data è un array di righe validate (OverviewStats[]).
  const overviewRow = Array.isArray(overview.data) ? overview.data[0] : undefined;
  const nf2 = new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const nf0 = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 0 });
  const nd = t('common.nd', 'N/D');

  const cards: StatCard[] = overviewRow
    ? [
        {
          key: 'matches',
          label: psy('cards.matches', 'Partite'),
          value: nf0.format(overviewRow.matches_played ?? 0),
        },
        {
          key: 'minutes',
          label: psy('cards.minutes', 'Minuti'),
          value: nf0.format(overviewRow.minutes_played_avg ?? 0),
        },
        {
          key: 'rating',
          label: psy('cards.rating', 'Valutazione'),
          value:
            overviewRow.rating_avg === null || overviewRow.rating_avg === undefined
              ? nd
              : nf2.format(Number(overviewRow.rating_avg)),
        },
        {
          key: 'goals',
          label: psy('cards.goals', 'Gol'),
          value: nf0.format(overviewRow.total_goals ?? 0),
        },
        {
          key: 'assists',
          label: psy('cards.assists', 'Assist'),
          value: nf0.format(overviewRow.total_assists ?? 0),
        },
        {
          key: 'cards',
          label: psy('cards.cards', 'Cartellini'),
          value: `${nf0.format(overviewRow.total_yellow_cards ?? 0)}/${nf0.format(overviewRow.total_red_cards ?? 0)}`,
        },
      ]
    : [];

  const positionMap: PositionAverages = (ratings.data ?? []).reduce<PositionAverages>((acc, r) => {
    acc[r.position] = {
      avg: r.averageRating,
      count: r.matchesPlayed,
      row: r.row,
      col: r.col,
      colCount: r.colCount,
      rowCount: r.rowCount,
      displayY: r.displayY,
      matches: r.matches,
    };
    return acc;
  }, {});

  const styles = StyleSheet.create({
    container: { backgroundColor: theme.colors.transparent, flex: 1 },
    content: { padding: theme.spacing.lg },
    errorCardRow: {
      alignItems: 'center',
      backgroundColor: theme.colors.transparent,
      borderRadius: theme.radius.md,
      flexDirection: 'row',
      gap: theme.spacing.sm,
      justifyContent: 'center',
      marginBottom: theme.spacing.xl,
      padding: theme.spacing.lg,
    },
    errorText: { color: theme.colors.danger, fontSize: theme.fontSizes.sm },
    retryLink: {
      color: theme.colors.textPrimary,
      fontSize: theme.fontSizes.sm,
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    spacer: { height: theme.spacing.xl },
  });
  const prosConsLoading = generalStats.isLoading && !generalStats.data;
  const prosConsError = Boolean(generalStats.error);
  const ratingsItems = Array.isArray(ratings.data) ? ratings.data : [];
  const superpowersItems = Array.isArray(superpowers.data) ? superpowers.data : [];
  const ratingsLoading = ratings.isLoading && ratingsItems.length === 0;
  const superpowersLoading = superpowers.isLoading && superpowersItems.length === 0;
  const superpowersInfoMessage = superpowersEnabled
    ? superpowersLoading
      ? psy('superpowers.loading', 'Sto analizzando i superpoteri…')
      : null
    : psy('superpowers.selectCompetition', 'Seleziona una competizione');
  const synopsisPerf = useMemo(() => {
    const status = isError ? 'error' : isEmpty ? 'empty' : 'success';

    return {
      metrics: {
        cardsCount: cards.length,
        consCount: prosCons.cons.length,
        overviewRowsCount: Array.isArray(overview.data) ? overview.data.length : 0,
        prosCount: prosCons.pros.length,
        ratingsCount: ratingsItems.length,
        scopeKey,
        seasonStatsCount: seasonStats.data ? 1 : 0,
        superpowersCount: superpowersItems.length,
        superpowersEnabled,
      },
      status,
    } as const;
  }, [
    cards.length,
    isEmpty,
    isError,
    overview.data,
    prosCons.cons.length,
    prosCons.pros.length,
    ratingsItems.length,
    scopeKey,
    seasonStats.data,
    superpowersEnabled,
    superpowersItems.length,
  ]);

  usePlayerPerfOpen({
    analyticsEvent: 'Player.Synopsis.Perf.Open',
    loading: loading || ratingsLoading || superpowersLoading || prosConsLoading,
    metrics: synopsisPerf.metrics,
    scope: 'player.synopsis',
    status: synopsisPerf.status,
  });

  // Render JSX
  return (
    <QueryState
      isLoading={loading}
      error={isError ? error : null}
      isEmpty={isEmpty}
      renderLoading={() => (
        <ScrollView
          style={styles.container}
          contentContainerStyle={styles.content}
          testID="screen.player.synopsis.loading"
        >
          <SeasonSummaryCard stats={null} isLoading />
          <StatsCardsSkeleton />
          <SuperpowersList
            items={[]}
            infoMessage={
              superpowersEnabled
                ? psy('superpowers.loading', 'Sto analizzando i superpoteri…')
                : psy('superpowers.selectCompetition', 'Seleziona una competizione')
            }
            error={Boolean(superpowers.error)}
            onRetry={() => {
              void superpowers.refetch();
            }}
          />
          <PositionRatingsFieldSkeleton />
          <ProsCons data={{ pros: [], cons: [], meta: { matches: 0, minutesAvg: null } }} loading />
          <View style={styles.spacer} />
        </ScrollView>
      )}
      renderError={() => (
        <AppErrorState
          title={psy('error.generic', 'Si è verificato un errore')}
          testID="screen.player.synopsis.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={psy('empty.generic', 'Nessun elemento disponibile.')}
          testID="screen.player.synopsis.empty"
        />
      )}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        testID="screen.player.synopsis"
      >
        <SeasonSummaryCard stats={seasonStats.data ?? null} isLoading={seasonStats.isLoading} />

        {/* Stats cards con fallback locale */}
        {overview.error ? (
          <View style={styles.errorCardRow}>
            <Text style={styles.errorText}>
              {psy('cards.error', 'Impossibile caricare statistiche')}
            </Text>
            <Text
              accessibilityRole="button"
              style={styles.retryLink}
              onPress={() => {
                void overview.refetch?.();
              }}
            >
              {t('common.retry', 'Riprova')}
            </Text>
          </View>
        ) : cards.length > 0 ? (
          <StatsCards cards={cards} />
        ) : null}

        {/* Superpowers */}
        <SuperpowersList
          items={superpowersItems}
          error={Boolean(superpowers.error)}
          onRetry={() => {
            void superpowers.refetch();
          }}
          {...(superpowersInfoMessage ? { infoMessage: superpowersInfoMessage } : {})}
        />

        {/* Field ratings */}
        {ratingsLoading ? (
          <PositionRatingsFieldSkeleton />
        ) : (
          <PositionRatingsField
            positions={positionMap}
            error={Boolean(ratings.error)}
            onRetry={() => {
              void ratings.refetch?.();
            }}
          />
        )}

        {/* Pros & Cons */}
        <ProsCons
          data={prosCons}
          loading={prosConsLoading}
          error={prosConsError}
          onRetry={() => {
            void generalStats.refetch?.();
          }}
        />

        <View style={styles.spacer} />
      </ScrollView>
    </QueryState>
  );
}
