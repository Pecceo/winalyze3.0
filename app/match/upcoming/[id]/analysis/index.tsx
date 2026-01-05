import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { View, StyleSheet } from 'react-native';

// Nota: SafeAreaView di react-native-safe-area-context non accetta style tipizzato in alcune config TS,
// ma a runtime supporta la prop. Usiamo un wrapper View per evitare l'errore di typing del linter.

import { PreMatchAnalysisScreen } from '@/src/modules/match/upcoming/analysis';

// Thin route: legge i parametri e delega alla Screen del modulo in src
export default function Route(
  props?: {
    homeTeam?: { id: string; name?: string; logo?: string };
    awayTeam?: { id: string; name?: string; logo?: string };
    leagueId?: string;
  },
) {
  const { homeTeamId, awayTeamId, leagueId, homeTeamName, awayTeamName, homeTeamLogo, awayTeamLogo } = useLocalSearchParams();

  // const _id = Array.isArray(id) ? id[0] : id; // (non usato in questa route)
  const _homeTeamId = props?.homeTeam?.id ?? (Array.isArray(homeTeamId) ? homeTeamId[0] : homeTeamId);
  const _awayTeamId = props?.awayTeam?.id ?? (Array.isArray(awayTeamId) ? awayTeamId[0] : awayTeamId);
  const _leagueId = props?.leagueId ?? (Array.isArray(leagueId) ? leagueId[0] : leagueId);

  // In assenza di parametri sufficienti, mostra un contenitore vuoto (thin route: niente UI complessa in app)
  if (!_homeTeamId || !_awayTeamId || !_leagueId) {
    return (
      <View style={styles.safe}>
        <View />
      </View>
    );
  }

  return (
    <PreMatchAnalysisScreen
      homeTeam={{ id: String(_homeTeamId), name: String(props?.homeTeam?.name ?? homeTeamName ?? ''), logo: String(props?.homeTeam?.logo ?? homeTeamLogo ?? '') }}
      awayTeam={{ id: String(_awayTeamId), name: String(props?.awayTeam?.name ?? awayTeamName ?? ''), logo: String(props?.awayTeam?.logo ?? awayTeamLogo ?? '') }}
      leagueId={String(_leagueId)}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
});
