import { router, Slot, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeagueBackground } from '@/app-lib/league/LeagueBackground';
import { LeagueProvider } from '@/app-lib/league/LeagueContext';
import { LeagueHeader } from '@/app-lib/league/LeagueHeader';
import { useLeagueDetailModel } from '@/app-lib/league/useLeagueDetailModel';
import { useLeagueHeaderScroll } from '@/app-lib/league/useLeagueHeaderScroll';
import { useAppTheme } from '@/core/theme';
import { AppEmptyState, AppErrorState } from '@/shared/ui/states';
import { isHiddenLeagueId } from '@/shared/utils/hiddenLeagues';
import { ld } from '@/src/modules/leagues/detail/i18n/register';

export default function LeagueDetailLayout() {
  const theme = useAppTheme();
  const raw = useLocalSearchParams();
  const leagueId =
    typeof raw.id === 'string' ? raw.id : Array.isArray(raw.id) ? (raw.id[0] ?? null) : null;
  const hidden = isHiddenLeagueId(leagueId);
  const state = useLeagueDetailModel(leagueId, hidden);
  const headerScroll = useLeagueHeaderScroll();
  const insets = useSafeAreaInsets();
  return (
    <LeagueBackground>
      <StatusBar style="light" />
      <View
        style={[
          styles.root,
          { backgroundColor: theme.colors.transparent, paddingBottom: insets.bottom },
        ]}
        testID="screen.league"
      >
        {hidden ? (
          <View style={styles.center} testID="screen.league.unavailable">
            <AppEmptyState
              title={ld('state.unavailable', 'Lega non disponibile')}
              subtitle={ld(
                'state.unavailableDetail',
                "Questo campionato non è disponibile nell'app.",
              )}
            />
          </View>
        ) : state.loading ? (
          <View style={styles.center} testID="screen.league.loading">
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : !state.model ? (
          <View style={styles.center} testID="screen.league.error">
            <AppErrorState
              title={ld('state.unavailable', 'Lega non disponibile')}
              subtitle={state.error ?? ld('state.noSeason', 'Nessuna stagione disponibile.')}
              onRetry={state.retry}
              retryLabel={ld('state.retry', 'Riprova')}
              secondaryActionLabel={ld('header.back', 'Indietro')}
              onSecondaryAction={() => router.back()}
              retryTestID="league.open.retry"
            />
          </View>
        ) : (
          <LeagueProvider
            value={{
              leagueId: leagueId ?? '',
              leagueData: state.model.leagueData,
              loading: false,
              error: state.error,
              seasonOptions: state.model.seasonOptions,
              seasonLoading: state.pendingSeason !== null,
              pendingSeason: state.pendingSeason,
              selectSeason: state.selectSeason,
              retry: state.retry,
              headerScroll,
            }}
          >
            <LeagueHeader />
            <View style={styles.content} testID="screen.league.content">
              <Slot />
            </View>
          </LeagueProvider>
        )}
      </View>
    </LeagueBackground>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center' },
  content: { flex: 1 },
  root: { flex: 1 },
});
