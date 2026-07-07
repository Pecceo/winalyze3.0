// File: src/modules/leagues/performance/screens/PerformanceScreen.tsx
// Descrizione: Screen orchestratore thin per la vista Performance di una league.
// Responsabilità: Iniziare tracking evento apertura, gestire stato derivato dal hook e comporre componenti.
// Utilizzo: Richiamato da route associata alla sezione performance della league.

// Import librerie di base
import * as ScreenOrientation from 'expo-screen-orientation';
import { Maximize2, X } from 'lucide-react-native';
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Platform, View, useWindowDimensions } from 'react-native';
import type { TextStyle, ViewStyle } from 'react-native';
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
import { Text, useAppTheme } from '@/core/theme';
import { useLeaguePerfOpen } from '@/modules/leagues/utils/useLeaguePerfOpen';
import { AppEmptyState, AppErrorState, QueryState } from '@/shared/ui/states';

// Import componenti/moduli interni
import { ComparisonBanner } from '../components/ComparisonBanner';
import { LoadingState } from '../components/LoadingState';
import { PerformanceTable } from '../components/PerformanceTable';
import { ViewModeToggle } from '../components/ViewModeToggle';
import { PerformanceProvider, usePerformance } from '../context/PerformanceProvider';
import { registerLeaguePerformanceI18n, lp } from '../i18n/register';

export type PerformanceScreenProps = {
  leagueId: string;
  seasonId?: string | number | null;
  leagueInfo?: { name?: string | null; logo?: string | null };
};

// Nome e ruolo: PerformanceScreen — orchestratore della vista performance.
export function PerformanceScreen({
  leagueId,
  seasonId = null,
  leagueInfo,
}: PerformanceScreenProps) {
  registerLeaguePerformanceI18n();
  return (
    <PerformanceProvider leagueId={leagueId} seasonId={seasonId}>
      <PerformanceInnerScreen
        leagueId={leagueId}
        seasonId={seasonId}
        {...(leagueInfo ? { leagueInfo } : {})}
      />
    </PerformanceProvider>
  );
}

function PerformanceInnerScreen({
  leagueId,
  seasonId,
  leagueInfo,
}: {
  leagueId: string;
  seasonId?: string | number | null;
  leagueInfo?: { name?: string | null; logo?: string | null };
}) {
  const theme = useAppTheme();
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
  const [orientationReady, setOrientationReady] = useState(true);
  const hasOpenedFullscreen = useRef(false);
  const { width, height } = useWindowDimensions();
  const insets = useContext(SafeAreaInsetsContext);
  const anim = useSharedValue(0);
  const styles = useMemo(() => {
    const next: {
      closeButton: ViewStyle;
      container: ViewStyle;
      fullscreenButton: ViewStyle;
      fullscreenButtonText: TextStyle;
      fullscreenContent: ViewStyle;
      fullscreenCtaWrap: ViewStyle;
      fullscreenModal: ViewStyle;
      rotatedFallback: ViewStyle;
      toggleWrapper: ViewStyle;
      topBar: ViewStyle;
    } = {
      closeButton: {
        alignSelf: 'flex-end',
        backgroundColor: theme.colors.glassOverlay,
        borderRadius: theme.borderRadii.pill,
        marginBottom: theme.spacing.sm,
        padding: theme.spacing.sm,
      },
      container: {
        backgroundColor: theme.colors.transparent,
        flex: 1,
        padding: theme.spacing.sm,
      },
      fullscreenButton: {
        alignItems: 'center',
        backgroundColor: theme.colors.glassOverlay,
        borderColor: theme.colors.glassBorder,
        borderRadius: theme.borderRadii.pill,
        borderWidth: 1,
        flexDirection: 'row',
        gap: theme.spacing.xs,
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
      },
      fullscreenButtonText: {
        color: theme.colors.textPrimary,
        fontFamily: theme.fonts.semibold,
        fontSize: theme.fontSizes.sm,
      },
      fullscreenContent: { flex: 1 },
      fullscreenCtaWrap: { marginBottom: theme.spacing.sm, marginTop: theme.spacing.sm },
      fullscreenModal: {
        backgroundColor: theme.colors.black,
        flex: 1,
        padding: 0,
      },
      rotatedFallback: { alignSelf: 'center', transform: [{ rotate: '90deg' }] },
      toggleWrapper: { flex: 1 },
      topBar: {
        alignItems: 'center',
        flexDirection: 'row',
        justifyContent: 'space-between',
      },
    };

    return next;
  }, [theme]);

  // Effetti
  useEffect(() => {
    track('Leagues.Performance.Opened', { leagueId, seasonId });
  }, [leagueId, seasonId]);

  useEffect(() => {
    if (isFullscreen) {
      setIsModalVisible(true);
      anim.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
      return undefined;
    }
    if (!isModalVisible) return undefined;
    if (!orientationReady) {
      anim.value = withTiming(1, { duration: 120, easing: Easing.out(Easing.cubic) });
      return undefined;
    }
    anim.value = withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(setIsModalVisible)(false);
    });
    return undefined;
  }, [anim, isFullscreen, isModalVisible]);

  useEffect(() => {
    let cancelled = false;
    const setReady = (value: boolean) => {
      if (!cancelled) setOrientationReady(value);
    };
    const updateOrientation = async () => {
      if (!isFullscreen && !hasOpenedFullscreen.current) {
        setReady(true);
        return;
      }
      if (isFullscreen) {
        hasOpenedFullscreen.current = true;
      }
      setReady(false);
      if (Platform.OS === 'web') {
        setOrientationFallback(isFullscreen);
        setReady(true);
        return;
      }
      try {
        if (isFullscreen) {
          const can = await ScreenOrientation.supportsOrientationLockAsync(
            ScreenOrientation.OrientationLock.LANDSCAPE,
          );
          if (cancelled) return;
          if (!can) {
            setOrientationFallback(true);
            setReady(true);
            return;
          }
          await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
          if (cancelled) return;
          setOrientationFallback(false);
          setReady(true);
          return;
        }
        await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.DEFAULT);
        if (cancelled) return;
        setOrientationFallback(false);
        setReady(true);
      } catch (err) {
        if (!cancelled) {
          setOrientationFallback(isFullscreen);
          setReady(true);
        }
        track('Leagues.Performance.OrientationLock.Failed', {
          leagueId,
          seasonId,
          message: err instanceof Error ? err.message : String(err),
        });
      }
    };
    void updateOrientation();
    return () => {
      cancelled = true;
    };
  }, [isFullscreen, leagueId, seasonId]);

  // Derivazioni memorizzate
  const rows = useMemo(() => sortedTeamStats ?? [], [sortedTeamStats]);
  const performancePerf = useMemo(() => {
    const status = error ? 'error' : rows.length === 0 ? 'empty' : 'success';

    return {
      metrics: {
        rowsCount: rows.length,
        selectedTeamsCount: selectedTeams.length,
        viewMode,
      },
      status,
    } as const;
  }, [error, rows.length, selectedTeams.length, viewMode]);

  useLeaguePerfOpen({
    analyticsEvent: 'Leagues.Performance.Perf.Open',
    loading: isLoading,
    metrics: performancePerf.metrics,
    scope: 'leagues.performance',
    status: performancePerf.status,
  });

  const rotatedSize = useMemo(() => ({ width: height, height: width }), [height, width]);
  const rotatedStyle = orientationFallback ? [styles.rotatedFallback, rotatedSize] : null;
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: anim.value,
    transform: [{ translateY: 8 * (1 - anim.value) }],
  }));
  const fullscreenPadding = useMemo(() => {
    const safeInsets = insets ?? { top: 0, bottom: 0, left: 0, right: 0 };
    if (isModalVisible) {
      return {
        paddingTop: safeInsets.top * 0.5,
        paddingBottom: safeInsets.bottom * 0.2,
        paddingLeft: safeInsets.left * 0.7,
        paddingRight: safeInsets.right * 0.005,
      };
    }
    const cappedSafeTop = Math.min(safeInsets.top, theme.spacing.md);
    const baseTop = theme.spacing.xs * 0.25;
    const baseRight = theme.spacing.sm * 0.5 + theme.spacing.xs * 0.5;
    const baseLeft = theme.spacing.sm + theme.spacing.xs;
    const baseBottom = theme.spacing.sm + theme.spacing.xs;
    return {
      paddingTop: baseTop + cappedSafeTop,
      paddingBottom: baseBottom + safeInsets.bottom,
      paddingLeft: baseLeft + safeInsets.left,
      paddingRight: baseRight + safeInsets.right,
    };
  }, [insets, isModalVisible, theme]);

  const closeFullscreen = () => {
    setIsFullscreen(false);
  };

  return (
    <QueryState
      isLoading={isLoading}
      error={error ?? null}
      isEmpty={rows.length === 0}
      renderLoading={() => (
        <View testID="screen.league.performance.loading">
          <LoadingState />
        </View>
      )}
      renderError={(err) => {
        let fallback = lp('error.generic', 'Si e verificato un errore');
        if (errorType === 'network')
          fallback = lp('error.network', 'Problema di connessione. Riprova.');
        if (errorType === 'abort') fallback = lp('error.abort', 'Operazione annullata.');
        if (errorType === 'validation') fallback = lp('error.validation', 'Dati non validi.');
        const message =
          typeof err === 'string' && err.trim().length > 0 ? err : (error ?? undefined);
        const safe = message && message.trim().length > 0 ? message : fallback;
        return (
          <View testID="performance-error">
            <AppErrorState
              title={safe}
              debugMessage={typeof message === 'string' ? message : undefined}
              testID="screen.league.performance.error"
            />
          </View>
        );
      }}
      renderEmpty={() => {
        track('Leagues.Performance.EmptyState.Rendered', { leagueId, seasonId, viewMode });
        return (
          <View testID="performance-empty">
            <AppEmptyState
              title={lp('empty', 'Nessuna statistica disponibile per questo campionato')}
              testID="screen.league.performance.empty"
            />
          </View>
        );
      }}
    >
      <View style={styles.container} testID="screen.league.performance">
        <View style={styles.topBar}>
          <View style={styles.toggleWrapper}>
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </View>
          {isRefreshing ? (
            <ActivityIndicator
              testID="performance-refresh-indicator"
              size="small"
              color={theme.colors.textSecondary}
            />
          ) : null}
        </View>
        <View style={styles.fullscreenCtaWrap}>
          <TouchableRipple
            onPress={() => setIsFullscreen(true)}
            style={styles.fullscreenButton}
            testID="league.performance.fullscreen"
          >
            <>
              <Maximize2 size={16} color={theme.colors.textPrimary} />
              <Text style={styles.fullscreenButtonText}>
                {lp('fullscreen.enter', 'Schermo intero')}
              </Text>
            </>
          </TouchableRipple>
        </View>
        <ComparisonBanner count={selectedTeams.length} onReset={resetSelection} />
        {orientationReady ? (
          <PerformanceTable density="default" animateRows {...(leagueInfo ? { leagueInfo } : {})} />
        ) : null}

        <Modal
          visible={isModalVisible}
          animationType="fade"
          presentationStyle="overFullScreen"
          transparent
          supportedOrientations={['landscape-left', 'landscape-right']}
        >
          <Animated.View style={[styles.fullscreenModal, fullscreenPadding, animatedStyle]}>
            <TouchableRipple
              onPress={closeFullscreen}
              style={styles.closeButton}
              accessibilityLabel={lp('fullscreen.close', 'Chiudi schermo intero')}
              testID="performance-fullscreen-close"
            >
              <X color={theme.colors.textPrimary} size={25} />
            </TouchableRipple>
            <ComparisonBanner
              count={selectedTeams.length}
              onReset={resetSelection}
              showHints={false}
            />
            <View style={[styles.fullscreenContent, rotatedStyle]}>
              {orientationReady ? (
                <PerformanceTable
                  density="fullscreen"
                  animateRows
                  {...(leagueInfo ? { leagueInfo } : {})}
                />
              ) : null}
            </View>
          </Animated.View>
        </Modal>
      </View>
    </QueryState>
  );
}
// Esportazioni: named export PerformanceScreen.
