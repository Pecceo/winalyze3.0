import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useLeagueContext } from '@/app-lib/league/LeagueContext';
import { LeagueTabFrame } from '@/app-lib/league/LeagueTabFrame';
import { QuotesScreen } from '@/modules/leagues/quotes';
import { AppEmptyState } from '@/shared/ui/states';
import { useSupabaseAuth } from '@/core/auth/SupabaseAuthProvider';
import { isMinorFromBirthDate } from '@/core/utils/birthDate';

export default function LeagueQuotesRoute() {
  const league = useLeagueContext();
  const leagueId = league?.leagueId;
  const auth = useSupabaseAuth();
  const isAuthReady = !auth.loading;
  const isMinor = isAuthReady ? isMinorFromBirthDate(auth.user?.birthDate ?? null) : false;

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
              title="Contenuto riservato ai maggiori di 18 anni"
              subtitle="Questa sezione e limitata per gli account minorenni."
            />
          </View>
        ) : (
          <QuotesScreen leagueId={leagueId} />
        )
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Lega non disponibile</Text>
        </View>
      )}
    </LeagueTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: '#E0E0E0' },
});
