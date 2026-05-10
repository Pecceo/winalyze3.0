// File: src/modules/match/completed/ball-coordinates/screens/MatchBallCoordinatesTabScreen.tsx
// Descrizione: Schermata/tab “Ball Coordinates” per match completati.
// Responsabilità: Orchestrare UI, flags, analytics e agganciare hooks di fetching/filtri.
// Utilizzo: Inclusa nella route dei match completati; screen “thin” con delega a componenti del modulo.

// Import librerie di base
import React, { useEffect, useMemo, useRef, type Component } from 'react';
import {
  AccessibilityInfo,
  findNodeHandle,
  ScrollView,
  View,
  useWindowDimensions,
} from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isMatchCompletedBallCoordinatesEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import {
  useMatchPerfOpen,
  type MatchPerfStatus,
} from '@/modules/match/performance/useMatchPerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

import { LoadingState } from '../components/LoadingState';
import { ShotDetailsModal } from '../components/ShotDetailsModal';
import { ShotField } from '../components/ShotField';
import { ShotLegend } from '../components/ShotLegend';
import { ShotNavigator } from '../components/ShotNavigator';
import { TeamFilterChips } from '../components/TeamFilterChips';
import { useBallCoordinates } from '../hooks/useBallCoordinates';
import { useShotDetails } from '../hooks/useShotDetails';
import { bc, registerBallCoordinatesI18n } from '../i18n/register';
import type { MatchBallCoordinatesTabProps } from '../types';

// Nome e ruolo: MatchBallCoordinatesTabScreen — orchestratore della tab con gestione stati/edge.
// Quando viene usata: nella sezione match completati.
// Note tecniche: evita dipendenze RN non stubbate usando dimensioni conservative; usa flags per kill-switch.
type MarkerHandle = Component<unknown, unknown> | number | null;

export function MatchBallCoordinatesTabScreen({
  fixtureId,
  homeTeam,
  awayTeam,
}: MatchBallCoordinatesTabProps) {
  registerBallCoordinatesI18n();
  const theme = useAppTheme();
  const { width: windowWidth } = useWindowDimensions();
  const enabled = isMatchCompletedBallCoordinatesEnabled();
  const containerPadding = theme.spacing.lg;
  const maxFieldWidth = Math.min(420, Math.max(280, windowWidth - containerPadding * 2));
  const fieldWidth = Math.max(260, maxFieldWidth);
  const fieldHeight = Math.round(fieldWidth * 1.2);
  const styles = useMemo(
    () =>
      ({
        container: {
          backgroundColor: theme.colors.transparent,
          gap: theme.spacing.md,
        },
        fieldWrapper: {
          alignItems: 'center',
          justifyContent: 'center',
        },
      }) as const,
    [theme],
  );
  const paddedContainerStyle = [styles.container, { padding: containerPadding }];

  useEffect(() => {
    if (enabled) {
      track('Match.Completed.BallCoordinates.Opened', { fixtureId: String(fixtureId) });
    } else {
      track('Match.Completed.BallCoordinates.Disabled', { fixtureId: String(fixtureId) });
    }
  }, [enabled, fixtureId]);

  const ballCoordinates =
    useBallCoordinates({
      enabled,
      fixtureId,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
    }) ?? {};
  const shots = Array.isArray(ballCoordinates.shots) ? ballCoordinates.shots : [];
  const count = typeof ballCoordinates.count === 'number' ? ballCoordinates.count : shots.length;
  const selectedIndex =
    typeof ballCoordinates.selectedIndex === 'number' ? ballCoordinates.selectedIndex : 0;
  const selectIndex = ballCoordinates.selectIndex ?? (() => undefined);
  const next = ballCoordinates.next ?? (() => undefined);
  const prev = ballCoordinates.prev ?? (() => undefined);
  const filter = ballCoordinates.filter ?? 'all';
  const setFilter = ballCoordinates.setFilter ?? (() => undefined);
  const isLoading = Boolean(ballCoordinates.isLoading);
  const isError = Boolean(ballCoordinates.isError);
  const isEmpty = Boolean(ballCoordinates.isEmpty);
  const tableMissing = Boolean(ballCoordinates.tableMissing);

  const details = useShotDetails(fixtureId);

  // Ref al marker attualmente selezionato, per ripristinare il focus dopo la chiusura della modal
  const selectedMarkerRef = useRef<MarkerHandle>(null);

  // Precomputazione coordinate: qui restiamo semplici per ora, ma questo è il punto
  // giusto per calcolare e passare eventualmente punti precomputati a ShotField.

  const isEmptyState = tableMissing || isEmpty;
  const perfMetrics = useMemo(
    () => ({
      coordinatePointsCount: count,
      shotsCount: count,
      tableMissing,
      teamFilter: filter,
    }),
    [count, filter, tableMissing],
  );
  const perfStatus: MatchPerfStatus = !enabled
    ? 'disabled'
    : isError
      ? 'error'
      : isEmptyState
        ? 'empty'
        : 'success';
  useMatchPerfOpen({
    analyticsEvent: 'Match.Completed.BallCoordinates.Perf.Open',
    loading: enabled ? isLoading : false,
    metrics: perfMetrics,
    resetKey: fixtureId,
    scope: 'match.completed.coordinates',
    status: perfStatus,
  });

  if (!enabled) {
    return (
      <View style={paddedContainerStyle} testID="screen.match.coordinates.disabled">
        <AppEmptyState
          title={bc('disabled')}
          subtitle={bc('disabledSubtitle', 'Funzione in arrivo')}
        />
      </View>
    );
  }

  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? new Error('match.ballCoordinates') : null}
      isEmpty={isEmptyState}
      renderLoading={() => (
        <View style={paddedContainerStyle} testID="screen.match.coordinates.loading">
          <LoadingState label={bc('loading')} />
        </View>
      )}
      renderError={() => (
        <View style={paddedContainerStyle} testID="screen.match.coordinates.error">
          <AppErrorState
            title={bc('error.generic')}
            subtitle={bc('error.tryAgain', '')}
            testID="match.coordinates.error.state"
          />
        </View>
      )}
      renderEmpty={() => (
        <View style={paddedContainerStyle} testID="screen.match.coordinates.empty">
          {tableMissing ? (
            <AppEmptyState
              title={bc('tableMissing.title')}
              subtitle={bc('tableMissing.subtitle', '')}
              testID="match.coordinates.tableMissing"
            />
          ) : (
            <AppEmptyState title={bc('empty')} testID="match.coordinates.empty" />
          )}
        </View>
      )}
    >
      <ScrollView contentContainerStyle={paddedContainerStyle} testID="screen.match.coordinates">
        <TeamFilterChips
          filter={filter}
          onChange={setFilter}
          homeLogo={homeTeam.logo ?? null}
          awayLogo={awayTeam.logo ?? null}
        />

        <ShotNavigator index={selectedIndex} total={count} onPrev={prev} onNext={next} />

        <ShotLegend />

        <View style={styles.fieldWrapper}>
          <ShotField
            width={fieldWidth}
            height={fieldHeight}
            shots={shots}
            selectedIndex={selectedIndex}
            onSelect={(i) => {
              selectIndex(i);
              const shot = shots[i];
              if (shot) details.open(shot);
            }}
            onMarkerRefChange={(_, node) => {
              selectedMarkerRef.current = (node as MarkerHandle) ?? null;
            }}
          />
        </View>

        <ShotDetailsModal
          visible={details.visible}
          shot={details.shot}
          onClose={details.close}
          onAfterCloseFocus={() => {
            const handle = findNodeHandle?.(selectedMarkerRef.current);
            if (handle !== null && handle !== undefined)
              AccessibilityInfo?.setAccessibilityFocus?.(handle);
          }}
        />
      </ScrollView>
    </QueryState>
  );
}
