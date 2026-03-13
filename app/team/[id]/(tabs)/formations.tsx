import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTeamContext } from '@/app-lib/team/TeamContext';
import { TeamTabFrame } from '@/app-lib/team/TeamTabFrame';
import { leagueTokens } from '@/src/modules/leagues/detail/constants/tokens';
import { IdealFormationsTabScreen } from '@/src/modules/team/formations';

export default function FormationsRoute() {
  const team = useTeamContext();
  const { id } = useLocalSearchParams() as { id?: string };
  const paramId = id ?? '';
  const teamId = team?.teamId ?? paramId;
  return (
    <TeamTabFrame>
      {teamId ? (
        <IdealFormationsTabScreen teamId={teamId} competitionScope={team?.competitionScope} />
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
  message: { color: leagueTokens.colors.text },
});
