// File: src/modules/match/completed/ball-coordinates/screens/MatchBallCoordinatesTabScreen.tsx
// Descrizione: Schermata/tab “Ball Coordinates” per match completati.
// Responsabilità: Orchestrare UI, flags, analytics e agganciare hooks di fetching/filtri.
// Utilizzo: Inclusa nella route dei match completati; screen “thin” con delega a componenti del modulo.

// Import librerie di base
import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

// Import helper/utilità
import { track } from '@/core/analytics';
import { isMatchCompletedBallCoordinatesEnabled } from '@/core/flags';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';
import { LoadingState } from '../components/LoadingState';
import { ShotDetailsModal } from '../components/ShotDetailsModal';
import { ShotField } from '../components/ShotField';
import { ShotLegend } from '../components/ShotLegend';
import { ShotNavigator } from '../components/ShotNavigator';
import { TeamFilterChips } from '../components/TeamFilterChips';
// Import stili o tema
import { colors, layout, spacing, viewport } from '../constants/ui';
import { useBallCoordinates } from '../hooks/useBallCoordinates';
import { useShotDetails } from '../hooks/useShotDetails';
import { bc, registerBallCoordinatesI18n } from '../i18n/register';
import type { MatchBallCoordinatesTabProps } from '../types';

// Nome e ruolo: MatchBallCoordinatesTabScreen — orchestratore della tab con gestione stati/edge.
// Quando viene usata: nella sezione match completati.
// Note tecniche: evita dipendenze RN non stubbate usando dimensioni conservative; usa flags per kill-switch.
export function MatchBallCoordinatesTabScreen({
  fixtureId,
  homeTeam,
  awayTeam,
}: MatchBallCoordinatesTabProps) {
  registerBallCoordinatesI18n();
  const enabled = isMatchCompletedBallCoordinatesEnabled();
  const containerPadding = viewport.isSmallDevice ? layout.screenPaddingSmall : layout.screenPadding;
  const maxFieldWidth = viewport.isSmallDevice
    ? 280
    : Math.min(360, Math.max(280, viewport.width - containerPadding * 2));
  const fieldWidth = Math.max(240, maxFieldWidth);
  const fieldHeight = Math.round(fieldWidth * 0.6);
  const paddedContainerStyle = [styles.container, { padding: containerPadding }];

  useEffect(() => {
    if (enabled) {
      track('Match.Completed.BallCoordinates.Opened', { fixtureId: String(fixtureId) });
    } else {
      track('Match.Completed.BallCoordinates.Disabled', { fixtureId: String(fixtureId) });
    }
  }, [enabled, fixtureId]);

  if (!enabled) {
    return (
      <View style={paddedContainerStyle}>
        <AppEmptyState
          title={bc('disabled')}
          subtitle={bc('disabledSubtitle', 'Funzione in arrivo')}
        />
      </View>
    );
  }

  const {
    shots,
    count,
    selectedIndex,
    selectIndex,
    next,
    prev,
    filter,
    setFilter,
    isLoading,
    isError,
    isEmpty,
    tableMissing,
  } = useBallCoordinates({
    fixtureId,
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
  });

  const details = useShotDetails(fixtureId);

  // Ref al marker attualmente selezionato, per ripristinare il focus dopo la chiusura della modal
  const selectedMarkerRef = useRef<unknown | null>(null);

  // Accessibilità runtime-safe per evitare problemi con i tipi RN in ambienti non nativi
  type RNLike = {
    findNodeHandle?: (node: unknown) => number | null;
    AccessibilityInfo?: { setAccessibilityFocus?: (reactTag: number) => void };
  };
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const RN: RNLike = (() => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      return require('react-native');
    } catch {
      return {};
    }
  })();

  // Precomputazione coordinate: qui restiamo semplici per ora, ma questo è il punto
  // giusto per calcolare e passare eventualmente punti precomputati a ShotField.

  const isEmptyState = tableMissing || isEmpty;

  return (
    <QueryState
      isLoading={isLoading}
      error={isError ? new Error('match.ballCoordinates') : null}
      isEmpty={isEmptyState}
      renderLoading={() => (
        <View style={paddedContainerStyle}>
          <LoadingState label={bc('loading')} />
        </View>
      )}
      renderError={() => (
        <View style={paddedContainerStyle}>
          <AppErrorState title={bc('error.generic')} subtitle={bc('error.tryAgain', '')} />
        </View>
      )}
      renderEmpty={() => (
        <View style={paddedContainerStyle}>
          {tableMissing ? (
            <AppEmptyState
              title={bc('tableMissing.title')}
              subtitle={bc('tableMissing.subtitle', '')}
            />
          ) : (
            <AppEmptyState title={bc('empty')} />
          )}
        </View>
      )}
    >
      <ScrollView contentContainerStyle={paddedContainerStyle}>
        <TeamFilterChips
          filter={filter}
          onChange={setFilter}
          homeLogo={homeTeam.logo ?? null}
          awayLogo={awayTeam.logo ?? null}
        />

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
              selectedMarkerRef.current = node ?? null;
            }}
          />
        </View>

        <ShotNavigator index={selectedIndex} total={count} onPrev={prev} onNext={next} />

        <ShotLegend />

        <ShotDetailsModal
          visible={details.visible}
          shot={details.shot}
          onClose={details.close}
          onAfterCloseFocus={() => {
            const handle = RN.findNodeHandle?.(selectedMarkerRef.current as unknown);
            if (handle !== null && handle !== undefined)
              RN.AccessibilityInfo?.setAccessibilityFocus?.(handle);
          }}
        />
      </ScrollView>
    </QueryState>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    gap: spacing.md,
  },
  fieldWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
