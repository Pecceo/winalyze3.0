import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTeamContext } from '@/app-lib/team/TeamContext';
import { TeamTabFrame } from '@/app-lib/team/TeamTabFrame';
import { TeamMatchesTabScreen } from '@/modules/team/matches';

const EMPTY_MESSAGE_COLOR = '#E0E0E0';

// Thin route per la tab "Partite": legge l'id dalla route e delega al modulo matches.
export default function MatchesRoute() {
  const team = useTeamContext();
  const params = useLocalSearchParams() as { id?: string | string[] };
  const paramId = Array.isArray(params.id) ? params.id?.[0] : (params.id ?? '');
  const teamId = team?.teamId ?? paramId;
  return (
    <TeamTabFrame>
      {teamId ? (
        <TeamMatchesTabScreen teamId={String(teamId)} competitionScope={team?.competitionScope} />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Squadra non disponibile</Text>
        </View>
      )}
    </TeamTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: EMPTY_MESSAGE_COLOR },
});
