// File: src/modules/leagues/performance/screens/PerformanceScreen.tsx
// Descrizione: Screen orchestratore thin per la vista Performance di una league.
// Responsabilità: Iniziare tracking evento apertura, gestire stato derivato dal hook e comporre componenti.
// Utilizzo: Richiamato da route associata alla sezione performance della league.

// Import librerie di base
import * as ScreenOrientation from 'expo-screen-orientation';
import { X } from 'lucide-react-native';
import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { TouchableRipple } from 'react-native-paper';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

// Import helper/utilità (analytics)
import { track } from '@/core/analytics';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { ComparisonBanner } from '../components/ComparisonBanner';
import { LoadingState } from '../components/LoadingState';
import { PerformanceTable } from '../components/PerformanceTable';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { tokens } from '../constants/tokens';
import { PerformanceProvider, usePerformance } from '../context/PerformanceProvider';
import { registerLeaguePerformanceI18n, lp } from '../i18n/register';

export type PerformanceScreenProps = {
  leagueId: string;
};

// Nome e ruolo: PerformanceScreen — orchestratore della vista performance.
export function PerformanceScreen({ leagueId }: PerformanceScreenProps) {
  registerLeaguePerformanceI18n();
  return (
    <PerformanceProvider leagueId={leagueId}>
      <PerformanceInnerScreen leagueId={leagueId} />
    </PerformanceProvider>
  );
}

function PerformanceInnerScreen({ leagueId }: { leagueId: string }) {
  const {
    viewMode,
    setViewMode,
    selectedTeams,
    resetSelection,
    sortedTeamStats,
    isLoading,
    isRefreshing,
    error,
    errorType,
  } = usePerformance();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [orientationFallback, setOrientationFallback] = useState(false);
  const [tableEpoch, setTableEpoch] = useState(0);
  const { width, height } = useWindowDimensions();
  const insets = useContext(SafeAreaInsetsContext);
  const anim = useSharedValue(0);

  // Effetti
  useEffect(() => {
    track('Leagues.Performance.Opened', { leagueId });
  }, [leagueId]);

  useEffect(() => {
    if (isFullscreen) {
      setIsModalVisible(true);
      anim.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
      return undefined;
    }
    if (!isModalVisible) return undefined;
    anim.value = withTiming(
      0,
      { duration: 180, easing: Easing.out(Easing.cubic) },
      (finished) => {
        if (finished) runOnJS(setIsModalVisible)(false);
      },
    );
    return undefined;
  }, [anim, isFullscreen, isModalVisible]);

  useEffect(() => {
    if (!isModalVisible) {
      setOrientationFallback(false);
      return undefined;
    }
    let cancelled = false;
    const lock = async () => {
      if (Platform.OS === 'web') {
        setOrientationFallback(true);
        return;
      }
      try {
        const can = await ScreenOrientation.supportsOrientationLockAsync(
          ScreenOrientation.OrientationLock.LANDSCAPE,
        );
        if (cancelled) return;
        if (!can) {
          setOrientationFallback(true);
          return;
        }
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
        if (cancelled) return;
        setOrientationFallback(false);
      } catch (err) {
        if (!cancelled) setOrientationFallback(true);
        track('Leagues.Performance.OrientationLock.Failed', {
          leagueId,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    };
    lock();
    return () => {
      cancelled = true;
      setOrientationFallback(false);
      if (Platform.OS === 'web') return;
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT).catch(() => undefined);
    };
  }, [isModalVisible, leagueId]);

  // Derivazioni memorizzate
  const rows = useMemo(() => sortedTeamStats ?? [], [sortedTeamStats]);
  const rotatedStyle = orientationFallback
    ? [ui.rotatedFallback, { width: height, height: width }]
    : null;
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: anim.value,
    transform: [{ translateY: 8 * (1 - anim.value) }],
  }));
  const fullscreenPadding = useMemo(() => {
    const safeInsets = insets ?? { top: 0, bottom: 0, left: 0, right: 0 };
    const cappedSafeTop = Math.min(safeInsets.top, tokens.spacing.md);
    const baseTop = tokens.spacing.xs * 0.25;
    const baseRight = tokens.spacing.sm * 0.5 + tokens.spacing.xs * 0.5;
    const baseLeft = tokens.spacing.sm + tokens.spacing.xs;
    const baseBottom = tokens.spacing.sm + tokens.spacing.xs;
    return {
      paddingTop: baseTop + cappedSafeTop,
      paddingBottom: baseBottom + safeInsets.bottom,
      paddingLeft: baseLeft + safeInsets.left,
      paddingRight: baseRight + safeInsets.right,
    };
  }, [insets]);

  const closeFullscreen = () => {
    setIsFullscreen(false);
    setTableEpoch((n) => n + 1);
  };

  return (
    <QueryState
      isLoading={isLoading}
      error={error ?? null}
      isEmpty={rows.length === 0}
      renderLoading={() => <LoadingState />}
      renderError={(err) => {
        let fallback = lp('error.generic', 'Si e verificato un errore');
        if (errorType === 'network')
          fallback = lp('error.network', 'Problema di connessione. Riprova.');
        if (errorType === 'abort') fallback = lp('error.abort', 'Operazione annullata.');
        if (errorType === 'validation') fallback = lp('error.validation', 'Dati non validi.');
        const message =
          typeof err === 'string' && err.trim().length > 0 ? err : error ?? undefined;
        const safe = message && message.trim().length > 0 ? message : fallback;
        return (
          <AppErrorState
            title={safe}
            debugMessage={typeof message === 'string' ? message : undefined}
            testID="performance-error"
          />
        );
      }}
      renderEmpty={() => {
        track('Leagues.Performance.EmptyState.Rendered', { leagueId, viewMode });
        return (
          <AppEmptyState
            title={lp('empty', 'Nessuna statistica disponibile per questo campionato')}
            testID="performance-empty"
          />
        );
      }}
    >
      <View style={ui.container}>
        <View style={ui.topBar}>
          <View style={ui.toggleWrapper}>
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </View>
          {isRefreshing ? (
            <ActivityIndicator
              testID="performance-refresh-indicator"
              size="small"
              color={tokens.colors.textDim}
            />
          ) : null}
        </View>
        <View style={ui.fullscreenCtaWrap}>
          <TouchableRipple
            onPress={() => setIsFullscreen(true)}
            style={ui.fullscreenButton}
            testID="performance-fullscreen-button"
          >
            <Text style={ui.fullscreenButtonText}>{lp('fullscreen.enter', 'Schermo intero')}</Text>
          </TouchableRipple>
        </View>
        <ComparisonBanner count={selectedTeams.length} onReset={resetSelection} />
        <PerformanceTable key={`table-main-${tableEpoch}`} />

        <Modal
          visible={isModalVisible}
          animationType="fade"
          presentationStyle="fullScreen"
          supportedOrientations={["landscape-left", "landscape-right"]}
        >
          <Animated.View style={[ui.fullscreenModal, fullscreenPadding, animatedStyle]}>
            <TouchableRipple
              onPress={closeFullscreen}
              style={ui.closeButton}
              accessibilityLabel={lp('fullscreen.close', 'Chiudi schermo intero')}
              testID="performance-fullscreen-close"
            >
              <X color={tokens.colors.text} size={25} />
            </TouchableRipple>
            <ComparisonBanner count={selectedTeams.length} onReset={resetSelection} />
            <View
              style={[
                ui.fullscreenContent,
                rotatedStyle,
              ]}
            >
              <PerformanceTable key={`table-full-${tableEpoch}`} />
            </View>
          </Animated.View>
        </Modal>
      </View>
    </QueryState>
  );
}

// Stili locali
const ui = StyleSheet.create({
  closeButton: {
    alignSelf: 'flex-end',
    backgroundColor: tokens.colors.background,
    borderRadius: 999,
    marginBottom: tokens.spacing.sm,
    padding: tokens.spacing.sm,
  },
  container: { flex: 1, padding: tokens.spacing.sm, backgroundColor: 'transparent' },
  fullscreenButton: {
    alignItems: 'center',
    backgroundColor: tokens.colors.activeColumnBg,
    borderRadius: tokens.radii.md,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm,
  },
  fullscreenButtonText: { color: tokens.colors.text, fontWeight: '600' },
  fullscreenContent: { flex: 1 },
  fullscreenCtaWrap: { marginBottom: tokens.spacing.sm, marginTop: tokens.spacing.sm },
  fullscreenModal: {
    backgroundColor: 'transparent',
    flex: 1,
    padding: 0,
  },
  rotatedFallback: { alignSelf: 'center', transform: [{ rotate: '90deg' }] },
  toggleWrapper: { flexShrink: 1 },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});

// Esportazioni: named export PerformanceScreen.
