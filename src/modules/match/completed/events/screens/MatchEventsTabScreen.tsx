// File: src/modules/match/completed/events/screens/MatchEventsTabScreen.tsx
// Descrizione: Schermata/tab degli eventi per un match completato.
// Responsabilità: Orchestrare feature flag, tracking analytics, stato di caricamento/errore e rendering della lista eventi.
// Utilizzo: Invocata dal tab di match completato per mostrare il dettaglio cronologico degli eventi.

// Import librerie di base
import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';

// Import componenti/moduli interni
import { track } from '@/core/analytics';
import { isMatchCompletedEventsEnabled } from '@/core/flags';
import { VirtualList } from '@/shared/list/VirtualList';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { EventRow } from '../components/EventRow';
import { HalfHeader } from '../components/HalfHeader';
import { LoadingState } from '../components/LoadingState';
import { VarRow } from '../components/VarRow';
import { colors, spacing } from '../constants/ui';
import { useMatchEvents } from '../hooks/useMatchEvents';
import { registerMatchEventsI18n, me } from '../i18n/register';
import type { MatchEventsTabProps, RawEvent } from '../types';
import { EVENT_TYPE } from '../utils/events';

// Nome e ruolo: MatchEventsTabScreen — screen contenitore per la tab eventi di un match.
// Quando viene usata: nella navigazione del match completato, come tab dedicata agli eventi.
// Note tecniche: usa feature flag, tracking analytics e un hook dati dedicato (useMatchEvents).
export function MatchEventsTabScreen({ fixtureId, home_team_id }: MatchEventsTabProps) {
  // Stato e variabili locali
  registerMatchEventsI18n();
  const renderedTrackedRef = useRef(false);
  const openedAtRef = useRef<number | null>(null);
  const hasScrolledRef = useRef(false);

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

  if (!isMatchCompletedEventsEnabled()) {
    track('Match.Completed.Events.Disabled', { fixtureId });
    return (
      <AppEmptyState
        title={me('title', 'Eventi')}
        subtitle={me('empty', 'Nessun evento disponibile')}
      />
    );
  }

  const { data, isLoading, isError, sections } = useMatchEvents({ fixtureId });

  // Track Rendered una sola volta quando la lista ha dati validi
  useEffect(() => {
    if (!renderedTrackedRef.current && !isLoading && !isError && data && data.length > 0) {
      track('Match.Completed.Events.Rendered', { fixtureId, count: data.length });
      renderedTrackedRef.current = true;
    }
  }, [isLoading, isError, data, fixtureId]);

  // Handlers
  const renderItem = ({ item }: { item: RawEvent }) => {
    if (item?.type?.id === EVENT_TYPE.VAR) return <VarRow event={item} />;
    return <EventRow event={item} homeTeamId={home_team_id} />;
  };

  const sectionsData = [
    { title: me('halves.first', 'Primo tempo'), data: sections.first, key: 'first' },
    { title: me('halves.second', 'Secondo tempo'), data: sections.second, key: 'second' },
  ];

  // Render JSX
  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? new Error('match.events') : null}
      isEmpty={!data || data.length === 0}
      renderLoading={() => <LoadingState />}
      renderError={() => {
        track('Match.Completed.Events.Error', { fixtureId });
        return <AppErrorState title={me('error.generic', 'Si e verificato un errore')} />;
      }}
      renderEmpty={() => (
        <AppEmptyState
          title={me('title', 'Eventi')}
          subtitle={me('empty', 'Nessun evento disponibile')}
        />
      )}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{me('title', 'Eventi')}</Text>
        </View>

        {sectionsData.map((section) => (
          <View key={section.key}>
            <HalfHeader label={section.title} />
            <VirtualList
              data={section.data}
              keyExtractor={(item: RawEvent) => String(item.id)}
              renderItem={({ item }: { item: RawEvent }) => renderItem({ item })}
              onScrollBeginDrag={() => {
                if (!hasScrolledRef.current) {
                  hasScrolledRef.current = true;
                  track('Match.Completed.Events.FirstScroll', { fixtureId });
                }
              }}
            />
          </View>
        ))}
      </View>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.bg, flex: 1 },
  header: { padding: spacing.lg },
  title: { color: colors.text, fontSize: 18, fontWeight: '500' },
});

// Esportazioni: MatchEventsTabScreen è la Screen principale del modulo, usata dal barrel index.ts.
