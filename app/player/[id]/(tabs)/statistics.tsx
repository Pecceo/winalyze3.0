// Thin route: app/player/[id]/statistics
// Responsabilità: leggere il parametro id e montare la Screen del modulo src.
// Nessuna logica UI qui.

import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { usePlayerContext } from '@/app-lib/player/PlayerContext';
import { PlayerTabFrame } from '@/app-lib/player/PlayerTabFrame';
import { PlayerStatisticsTabScreen } from '@/modules/player/statistics';

const Params = z.object({ id: z.string().min(1) });
const EMPTY_MESSAGE_COLOR = '#E0E0E0';

export default function PlayerStatisticsRoute() {
  const player = usePlayerContext();
  const { id } = useLocalSearchParams();
  const parsed = Params.safeParse({ id: Array.isArray(id) ? id[0] : (id ?? '') });
  const playerId = player?.playerId ?? (parsed.success ? parsed.data.id : '');
  const positionName = player?.playerData?.position?.name ?? null;
  const detailedPositionName = player?.playerData?.detailed_position?.name ?? null;
  return (
    <PlayerTabFrame>
      {playerId ? (
        <PlayerStatisticsTabScreen
          playerId={playerId}
          playerPositionName={positionName}
          playerDetailedPositionName={detailedPositionName}
          competitionScope={player?.competitionScope}
        />
      ) : (
        <View style={styles.center}>
          <Text style={styles.message}>Giocatore non disponibile</Text>
        </View>
      )}
    </PlayerTabFrame>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  message: { color: EMPTY_MESSAGE_COLOR },
});
