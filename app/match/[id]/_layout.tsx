import { router, Slot, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import type { MatchData, MatchEvents, PenaltyShootout } from '@/app-lib/match/MatchContext';
import { MatchProvider } from '@/app-lib/match/MatchContext';
import { MatchHeader } from '@/app-lib/match/MatchHeader';
import { isMatchPreMatchMarketPickerEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import { getMatchHeaderReadModel } from '@/modules/route-headers/services';
import { MarketFamilyPickerModal } from '@/shared/components/MarketFamilyPickerModal';
import type { MarketFamily } from '@/shared/markets/types';
import { isFinalStatus } from '@/shared/utils/matchStatus';

type MatchRouteParams = {
  id?: string | string[];
};

const EMPTY_MATCH_EVENTS: MatchEvents = { home: [], away: [] };

function createEmptyPenaltyShootout(): PenaltyShootout {
  return { home: [], away: [] };
}

export default function MatchDetailLayout() {
  const { id } = useLocalSearchParams<MatchRouteParams>();
  const matchId = Array.isArray(id) ? id[0] : id;
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const theme = useAppTheme();
  const [matchEvents, setMatchEvents] = useState<MatchEvents>(EMPTY_MATCH_EVENTS);
  const [penaltyShootout, setPenaltyShootout] = useState<PenaltyShootout>(
    createEmptyPenaltyShootout,
  );
  const [prematchMarketFamily, setPrematchMarketFamily] = useState<MarketFamily | null>(null);
  const pickerEnabled = isMatchPreMatchMarketPickerEnabled();
  const styles = useMemo(
    () =>
      ({
        backButton: {
          backgroundColor: theme.colors.accent,
          borderRadius: theme.radius.sm,
          marginTop: theme.spacing.md,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
        },
        backButtonText: {
          color: theme.colors.accentContrast,
          fontFamily: theme.textVariants.label.fontFamily,
        },
        center: {
          alignItems: 'center',
          flex: 1,
          justifyContent: 'center',
        },
        errorText: {
          color: theme.colors.textMuted,
        },
        flex: {
          flex: 1,
        },
        loadingText: {
          color: theme.colors.textPrimary,
          marginTop: theme.spacing.sm,
        },
        root: {
          backgroundColor: theme.colors.background,
          flex: 1,
        },
      }) as const,
    [theme],
  );

  useEffect(() => {
    if (!matchId) {
      setMatchData(null);
      setMatchEvents(EMPTY_MATCH_EVENTS);
      setPenaltyShootout(createEmptyPenaltyShootout());
      setError('Nessun dato disponibile per questa partita');
      setLoading(false);
      return;
    }
    const numericMatchId = Number(matchId);
    if (!Number.isFinite(numericMatchId)) {
      setMatchData(null);
      setMatchEvents(EMPTY_MATCH_EVENTS);
      setPenaltyShootout(createEmptyPenaltyShootout());
      setError('Nessun dato disponibile per questa partita');
      setLoading(false);
      return;
    }

    let active = true;
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort();
      if (!active) return;
      active = false;
      setError('Tempo scaduto durante il caricamento della partita');
      setLoading(false);
    }, 10000);

    setLoading(true);
    setError(null);
    setMatchEvents(EMPTY_MATCH_EVENTS);
    setPenaltyShootout(createEmptyPenaltyShootout());

    void getMatchHeaderReadModel(numericMatchId, abortController.signal)
      .then((readModel) => {
        if (!active) return;
        if (!readModel) {
          setError('Nessun dato disponibile per questa partita');
          return;
        }

        setMatchData(readModel.matchData);
        setMatchEvents(readModel.matchEvents);
        setPenaltyShootout(readModel.penaltyShootout);
      })
      .catch(() => {
        if (active) {
          setError('Si è verificato un errore durante il caricamento dei dati');
        }
      })
      .finally(() => {
        clearTimeout(timeoutId);
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      clearTimeout(timeoutId);
      abortController.abort();
    };
  }, [matchId, retryAttempt]);

  useEffect(() => {
    setPrematchMarketFamily(null);
  }, [matchId]);

  const isFinished = isFinalStatus(matchData?.status);

  useEffect(() => {
    if (!matchData || isFinished) return;
    if (!pickerEnabled) {
      setPrematchMarketFamily('statistics');
    }
  }, [isFinished, matchData, pickerEnabled]);

  if (loading) {
    return (
      <View style={styles.root} testID="screen.match.loading">
        <View style={styles.center} testID="match.loading.content">
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text style={styles.loadingText}>Caricamento partita...</Text>
        </View>
      </View>
    );
  }

  if (error || !matchData) {
    return (
      <View style={styles.root} testID="screen.match.error">
        <View style={styles.center} testID="match.error.content">
          <Text style={styles.errorText}>
            {error || 'Nessun dato disponibile per questa partita'}
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.backButton}
            onPress={() => setRetryAttempt((attempt) => attempt + 1)}
            testID="match.error.retry"
          >
            <Text style={styles.backButtonText}>Riprova</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
            testID="match.error.back"
          >
            <Text style={styles.backButtonText}>Torna Indietro</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root} testID="screen.match">
      <MatchProvider
        key={matchId}
        value={{
          matchId: String(matchId ?? ''),
          isFinished,
          loading,
          matchData,
          matchEvents,
          penaltyShootout,
          prematchMarketFamily,
          setPrematchMarketFamily,
        }}
      >
        <MatchHeader />
        <View style={styles.flex} testID="screen.match.content">
          <Slot />
        </View>
        <MarketFamilyPickerModal
          visible={!isFinished && pickerEnabled && prematchMarketFamily === null}
          onSelect={setPrematchMarketFamily}
          presentation="compact"
        />
      </MatchProvider>
    </View>
  );
}
