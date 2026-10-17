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

const STARTER_TYPE_ID = 11;

function normalizeRoleName(value?: string | null) {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function isGoalkeeperRole(value?: string | null) {
  const normalized = normalizeRoleName(value);
  return [
    'goalkeeper',
    'keeper',
    'portiere',
    'portero',
    'arquero',
    'goleiro',
    'torwart',
    'gardien',
    'guarda-redes',
  ].some((token) => normalized.includes(token));
}

type RatingsWithLineups = {
  lineupsQuery?: {
    data?: Array<{ fixture_id?: unknown; type_id?: unknown }>;
  };
};
type LineupRows = NonNullable<RatingsWithLineups['lineupsQuery']>['data'];

type PlayerSynopsisResult = ReturnType<typeof usePlayerSynopsis>;

function hasSynopsisOverviewData(data: PlayerSynopsisResult['overview']['data']) {
  return Array.isArray(data) ? data.length > 0 : Boolean(data);
}

function buildPositionMap(ratingRows: NonNullable<PlayerSynopsisResult['ratings']['data']>) {
  return ratingRows.reduce<PositionAverages>((acc, rating) => {
    acc[rating.position] = {
      avg: rating.averageRating,
      count: rating.matchesPlayed,
      row: rating.row,
      col: rating.col,
      colCount: rating.colCount,
      rowCount: rating.rowCount,
      displayY: rating.displayY,
      matches: rating.matches,
    };
    return acc;
  }, {});
}

function countStarterFixtures(lineupRows: LineupRows) {
  if (!Array.isArray(lineupRows)) return null;

  const fixtureIds = new Set<string>();
  lineupRows.forEach((lineup) => {
    if (Number(lineup.type_id) !== STARTER_TYPE_ID) return;
    const fixtureId = lineup.fixture_id;
    if (fixtureId === null || fixtureId === undefined) return;
    fixtureIds.add(String(fixtureId));
  });
  return fixtureIds.size;
}

function getSuperpowersInfoMessage(enabled: boolean, loading: boolean) {
  if (!enabled) {
    return psy(
      'superpowers.selectCompetition',
      'Seleziona una competizione per vedere ranking nel campionato e nei Top 5 d’Europa',
    );
  }
  return loading ? psy('superpowers.loading', 'Sto analizzando i superpoteri…') : null;
}

function usePlayerSynopsisPrefetch({
  competitionScope,
  hasOverviewData,
  normalizedPlayerId,
  scopeKey,
  seasonStats,
  superpowersEnabled,
}: {
  competitionScope: PlayerCompetitionScope | undefined;
  hasOverviewData: boolean;
  normalizedPlayerId: string;
  scopeKey: string;
  seasonStats: PlayerSynopsisResult['seasonStats'];
  superpowersEnabled: boolean;
}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (process.env.NODE_ENV === 'test' || (hasOverviewData && seasonStats.data)) return;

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
  }, [
    competitionScope,
    hasOverviewData,
    normalizedPlayerId,
    queryClient,
    scopeKey,
    seasonStats.data,
    superpowersEnabled,
  ]);
}

export function PlayerSynopsisTabScreen({
  playerId,
  playerPositionName,
  competitionScope,
  seasonName,
}: {
  playerId: string;
  playerPositionName?: string;
  competitionScope?: PlayerCompetitionScope;
  seasonName?: string | null;
}) {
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

  return (
    <EnabledPlayerSynopsisScreen
      normalizedPlayerId={String(parsed.data.playerId)}
      playerPositionName={parsed.data.playerPositionName}
      competitionScope={competitionScope}
      seasonName={seasonName}
    />
  );
}

type EnabledPlayerSynopsisScreenProps = {
  normalizedPlayerId: string;
  playerPositionName: string | undefined;
  competitionScope: PlayerCompetitionScope | undefined;
  seasonName: string | null | undefined;
};

function usePlayerSynopsisScreenModel({
  normalizedPlayerId,
  playerPositionName,
  competitionScope,
  seasonName,
}: EnabledPlayerSynopsisScreenProps) {
  const theme = useAppTheme();
  const scopeKey = competitionScope?.cacheKey ?? 'all:none';

  // Stato: data fetching orchestrato dall’hook del modulo
  const { overview, generalStats, seasonStats, ratings, superpowers, prosCons, loading, error } =
    usePlayerSynopsis(normalizedPlayerId, playerPositionName, competitionScope);
  const hasOverviewData = hasSynopsisOverviewData(overview.data);
  const superpowersEnabled = competitionScope ? competitionScope.mode === 'single' : true;

  // Prefetch: quando la screen si monta, anticipa i blocchi realmente usati dalla screen.
  usePlayerSynopsisPrefetch({
    competitionScope,
    hasOverviewData,
    normalizedPlayerId,
    scopeKey,
    seasonStats,
    superpowersEnabled,
  });

  const isError = Boolean(error);
  const isEmpty = !hasOverviewData && !seasonStats.data;

  // Render: stati globali gestiti da QueryState

  // Derivati UI
  // overview.data è un array di righe validate (OverviewStats[]).
  const overviewRow = Array.isArray(overview.data) ? overview.data[0] : undefined;
  const positionMap = useMemo(() => buildPositionMap(ratings.data ?? []), [ratings.data]);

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
  const superpowersInfoMessage = getSuperpowersInfoMessage(superpowersEnabled, superpowersLoading);
  const isGoalkeeper = isGoalkeeperRole(playerPositionName);
  const lineupRows = (ratings as RatingsWithLineups).lineupsQuery?.data;
  const startsFromLineups = useMemo(() => countStarterFixtures(lineupRows), [lineupRows]);
  const synopsisPerf = useMemo(() => {
    const status = isError ? 'error' : isEmpty ? 'empty' : 'success';

    return {
      metrics: {
        cardsCount: overviewRow || seasonStats.data ? 1 : 0,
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
    isEmpty,
    isError,
    overview.data,
    overviewRow,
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

  return {
    error,
    generalStats,
    isEmpty,
    isError,
    isGoalkeeper,
    loading,
    overview,
    overviewRow,
    positionMap,
    prosCons,
    prosConsError,
    prosConsLoading,
    ratings,
    ratingsLoading,
    seasonName,
    seasonStats,
    startsFromLineups,
    styles,
    superpowers,
    superpowersEnabled,
    superpowersInfoMessage,
    superpowersItems,
  };
}

function EnabledPlayerSynopsisScreen(props: EnabledPlayerSynopsisScreenProps) {
  const {
    error,
    generalStats,
    isEmpty,
    isError,
    isGoalkeeper,
    loading,
    overview,
    overviewRow,
    positionMap,
    prosCons,
    prosConsError,
    prosConsLoading,
    ratings,
    ratingsLoading,
    seasonName,
    seasonStats,
    startsFromLineups,
    styles,
    superpowers,
    superpowersEnabled,
    superpowersInfoMessage,
    superpowersItems,
  } = usePlayerSynopsisScreenModel(props);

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
          <SeasonSummaryCard
            stats={null}
            overview={null}
            isGoalkeeper={isGoalkeeper}
            seasonName={seasonName ?? null}
            starts={startsFromLineups}
            isLoading
          />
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
        <SeasonSummaryCard
          stats={seasonStats.data ?? null}
          overview={overviewRow ?? null}
          isGoalkeeper={isGoalkeeper}
          seasonName={seasonName ?? null}
          starts={startsFromLineups}
          isLoading={seasonStats.isLoading}
        />

        {/* Fallback locale per dettagli overview non disponibili */}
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
