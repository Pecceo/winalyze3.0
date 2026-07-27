import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
import { isLeaguesQuotesEnabled } from '@/core/flags';
import { useAppTheme } from '@/core/theme';
import { isMinorFromBirthDate } from '@/core/utils/birthDate';
import { QuotesScreen } from '@/modules/leagues/quotes';
import { AppEmptyState } from '@/shared/ui/states';

export default function LeagueQuotesRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const seasonId = league?.leagueData?.season ?? null;
  const selectedSeason = league?.seasonOptions?.find((option) => option.id === seasonId);
  const progress = league?.leagueData?.progress;
  const endingAt = league?.leagueData?.endingAt;
  const endingTimestamp = endingAt
    ? new Date(
        /^\d{4}-\d{2}-\d{2}$/.test(endingAt) ? `${endingAt}T23:59:59.999Z` : endingAt,
      ).getTime()
    : Number.NaN;
  const seasonEnded =
    selectedSeason?.current === false ||
    (typeof progress?.playedMatches === 'number' &&
      typeof progress.totalMatches === 'number' &&
      progress.totalMatches > 0 &&
      progress.playedMatches >= progress.totalMatches) ||
    (Number.isFinite(endingTimestamp) && endingTimestamp < Date.now());
  const auth = useSupabaseAuth();
  const theme = useAppTheme();
  const isAuthReady = !auth.loading;
  const isMinor = isAuthReady ? isMinorFromBirthDate(auth.user?.birthDate ?? null) : false;
  const quotesEnabled = isLeaguesQuotesEnabled();

  if (!quotesEnabled) {
    return (
      <LeagueTabFrame>
        <View style={styles.center}>
          <AppEmptyState title="Funzione temporaneamente disabilitata" />
        </View>
      </LeagueTabFrame>
    );
  }

  return (
    <LeagueTabFrame>
      {leagueId ? (
        !isAuthReady ? (
          <View style={styles.center}>
            <AppEmptyState title="Caricamento profilo..." />
          </View>
        ) : isMinor ? (
          <View style={styles.center}>
            <AppEmptyState
              title="Accesso negato per limiti di eta"
              subtitle="Questa sezione non e disponibile per il tuo account."
            />
          </View>
        ) : (
          <QuotesScreen leagueId={leagueId} seasonEnded={seasonEnded} seasonId={seasonId} />
        )
      ) : (
        <View style={styles.center}>
          <Text style={[styles.message, { color: theme.colors.textPrimary }]}>
            Lega non disponibile
          </Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: {},
});
