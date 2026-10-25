// File: src/modules/match/completed/events/screens/MatchEventsTabScreen.tsx
// Descrizione: Schermata/tab degli eventi per un match completato.
// Responsabilità: Orchestrare feature flag, tracking analytics, stato di caricamento/errore e rendering della lista eventi.
// Utilizzo: Invocata dal tab di match completato per mostrare il dettaglio cronologico degli eventi.

// Import librerie di base
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { isMatchCompletedEventsEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { useMatchTabScroll } from '@/shared/hooks/useMatchTabScroll';
import { VirtualList } from '@/shared/list/VirtualList';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { EventRow } from '../components/EventRow';
import { HalfHeader } from '../components/HalfHeader';
import { LoadingState } from '../components/LoadingState';
import { useMatchEvents } from '../hooks/useMatchEvents';
import { registerMatchEventsI18n, me } from '../i18n/register';
import type { MatchEventsTabProps, RawEvent } from '../types';
import { computeRunningScore } from '../utils/events';

// Nome e ruolo: MatchEventsTabScreen — screen contenitore per la tab eventi di un match.
// Quando viene usata: nella navigazione del match completato, come tab dedicata agli eventi.
// Note tecniche: usa feature flag, tracking analytics e un hook dati dedicato (useMatchEvents).
export function MatchEventsTabScreen({ fixtureId, home_team_id }: MatchEventsTabProps) {
  // Stato e variabili locali
  registerMatchEventsI18n();
  const renderedTrackedRef = useRef(false);
  const openedAtRef = useRef<number | null>(null);
  const hasScrolledRef = useRef(false);
  const matchScroll = useMatchTabScroll('events');
  const theme = useAppTheme();
  const isEnabled = isMatchCompletedEventsEnabled();
  const { data, error, errorCode, isError, isLoading, refetch, sections, status } = useMatchEvents({
    fixtureId,
    enabled: isEnabled,
  });

  // Effetti (useEffect)
  useEffect(() => {
    track('Match.Completed.Events.Opened', { fixtureId });
    openedAtRef.current = Date.now();

    return () => {
      if (openedAtRef.current !== null) {
        const dwellMs = Date.now() - openedAtRef.current;
        track('Match.Completed.Events.Dwell', { fixtureId, dwell_ms: dwellMs });
      }
    };
  }, [fixtureId]);

  useEffect(() => {
    if (!isEnabled) {
      track('Match.Completed.Events.Disabled', { fixtureId });
    }
  }, [fixtureId, isEnabled]);

  // Track Rendered una sola volta quando la lista ha dati validi
  useEffect(() => {
    if (!renderedTrackedRef.current && !isLoading && status === 'success' && data.length > 0) {
      track('Match.Completed.Events.Rendered', { fixtureId, count: data.length });
      renderedTrackedRef.current = true;
    }
  }, [data, fixtureId, isLoading, status]);

  useEffect(() => {
    if (!isError || !error) {
      return;
    }

    track('Match.Completed.Events.Error', {
      fixtureId,
      code: errorCode ?? 'unknown',
      message: error.message,
    });
  }, [error, errorCode, fixtureId, isError]);

  type ListItem =
    | { type: 'header'; title: string; key: string }
    | {
        type: 'event';
        event: RawEvent;
        nextEvent?: RawEvent | null;
        previousEvent?: RawEvent | null;
        key: string;
      };

  const firstTitle = me('halves.first', 'Primo tempo');
  const secondTitle = me('halves.second', 'Secondo tempo');
  const extraFirstTitle = me('halves.extraFirst', 'Primo tempo supplementare');
  const extraSecondTitle = me('halves.extraSecond', 'Secondo tempo supplementare');
  const shootoutTitle = me('halves.shootout', 'Calci di rigore');

  const listData = useMemo<ListItem[]>(() => {
    const items: ListItem[] = [];
    const sectionItems = [
      {
        key: 'first',
        title: firstTitle,
        events: sections.first.filter((event) => event.player_id !== null),
        alwaysShowHeader: true,
      },
      {
        key: 'second',
        title: secondTitle,
        events: sections.second.filter((event) => event.player_id !== null),
        alwaysShowHeader: true,
      },
      {
        key: 'extra-first',
        title: extraFirstTitle,
        events: sections.extraFirst.filter((event) => event.player_id !== null),
        alwaysShowHeader: false,
      },
      {
        key: 'extra-second',
        title: extraSecondTitle,
        events: sections.extraSecond.filter((event) => event.player_id !== null),
        alwaysShowHeader: false,
      },
      {
        key: 'shootout',
        title: shootoutTitle,
        events: sections.shootout.filter((event) => event.player_id !== null),
        alwaysShowHeader: false,
      },
    ];
    const orderedEvents = sectionItems.flatMap((section) => section.events);
    const nextEventMap = new Map<string, RawEvent | null>();
    const previousEventMap = new Map<string, RawEvent | null>();
    orderedEvents.forEach((event, index) => {
      const nextEvent = index + 1 < orderedEvents.length ? orderedEvents[index + 1] : null;
      const previousEvent = index > 0 ? orderedEvents[index - 1] : null;
      nextEventMap.set(String(event.id), nextEvent);
      previousEventMap.set(String(event.id), previousEvent);
    });

    sectionItems.forEach((section) => {
      if (section.alwaysShowHeader || section.events.length > 0) {
        items.push({ type: 'header', title: section.title, key: `header-${section.key}` });
      }
      section.events.forEach((event) => {
        items.push({
          type: 'event',
          event,
          nextEvent: nextEventMap.get(String(event.id)) ?? null,
          previousEvent: previousEventMap.get(String(event.id)) ?? null,
          key: `event-${event.id}`,
        });
      });
    });

    return items;
  }, [
    extraFirstTitle,
    extraSecondTitle,
    firstTitle,
    secondTitle,
    sections.extraFirst,
    sections.extraSecond,
    sections.first,
    sections.second,
    sections.shootout,
    shootoutTitle,
  ]);
  const perfMetrics = useMemo(
    () => ({
      eventsCount: data.length,
      visibleEventsCount: listData.filter((item) => item.type === 'event').length,
      firstHalfEventsCount: sections.first.length,
      secondHalfEventsCount: sections.second.length,
      extraTimeEventsCount: sections.extraFirst.length + sections.extraSecond.length,
      shootoutEventsCount: sections.shootout.length,
      sectionsCount: listData.filter((item) => item.type === 'header').length,
    }),
    [
      data.length,
      listData,
      sections.extraFirst.length,
      sections.extraSecond.length,
      sections.first.length,
      sections.second.length,
      sections.shootout.length,
    ],
  );
  const perfStatus: MatchPerfStatus = !isEnabled
    ? 'disabled'
    : isError || status === 'error'
      ? 'error'
      : status === 'success' || status === 'empty'
        ? status
        : data.length > 0
          ? 'success'
          : 'empty';
  useMatchPerfOpen({
    analyticsEvent: 'Match.Completed.Events.Perf.Open',
    loading: isEnabled ? isLoading : false,
    metrics: perfMetrics,
    resetKey: fixtureId,
    scope: 'match.completed.events',
    status: perfStatus,
  });

  // Punteggio progressivo: calcolato sugli eventi-gol in ordine cronologico (rigori lotteria esclusi).
  const runningScore = useMemo(() => {
    const withPlayer = (arr: RawEvent[]) => arr.filter((event) => event.player_id !== null);
    const ordered = [
      ...withPlayer(sections.first),
      ...withPlayer(sections.second),
      ...withPlayer(sections.extraFirst),
      ...withPlayer(sections.extraSecond),
    ];
    return computeRunningScore(ordered, home_team_id);
  }, [home_team_id, sections.extraFirst, sections.extraSecond, sections.first, sections.second]);

  const renderItem = useCallback(
    ({ item }: { item: ListItem }) => {
      if (item.type === 'header') {
        return <HalfHeader label={item.title} />;
      }
      return (
        <EventRow
          event={item.event}
          homeTeamId={home_team_id}
          nextEvent={item.nextEvent}
          previousEvent={item.previousEvent}
          score={runningScore.get(String(item.event.id)) ?? null}
        />
      );
    },
    [home_team_id, runningScore],
  );

  const keyExtractor = useCallback((item: ListItem) => item.key, []);

  const styles = useMemo(
    () =>
      ({
        container: { backgroundColor: theme.colors.transparent, flex: 1 },
        listContent: { paddingBottom: theme.spacing.xl, paddingTop: theme.spacing.xs },
      }) as const,
    [theme],
  );

  if (!isEnabled) {
    return (
      <AppEmptyState
        title={me('title', 'Eventi')}
        subtitle={me('empty', 'Nessun evento disponibile')}
        testID="screen.match.events.disabled"
      />
    );
  }

  // Render JSX
  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? error : null}
      isEmpty={status === 'empty'}
      renderLoading={() => (
        <View testID="screen.match.events.loading">
          <LoadingState />
        </View>
      )}
      renderError={() => (
        <AppErrorState
          title={me('error.generic', 'Si e verificato un errore')}
          onRetry={refetch}
          retryLabel={me('retry', 'Riprova')}
          retryTestID="match-events-retry"
          testID="screen.match.events.error"
        />
      )}
      renderEmpty={() => (
        <AppEmptyState
          title={me('title', 'Eventi')}
          subtitle={me('empty', 'Nessun evento disponibile')}
          testID="screen.match.events.empty"
        />
      )}
    >
      <View style={styles.container} testID="screen.match.events">
        <VirtualList<ListItem>
          {...matchScroll}
          data={listData}
          keyExtractor={keyExtractor}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          onScrollBeginDrag={() => {
            if (!hasScrolledRef.current) {
              hasScrolledRef.current = true;
              track('Match.Completed.Events.FirstScroll', { fixtureId });
            }
          }}
        />
      </View>
    </QueryState>
  );
}

// Esportazioni: MatchEventsTabScreen è la Screen principale del modulo, usata dal barrel index.ts.
