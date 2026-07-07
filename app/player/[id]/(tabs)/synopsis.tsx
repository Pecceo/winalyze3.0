// Thin route: app/player/[id]/synopsis
// Legge il parametro id e monta la Screen del modulo src (player/synopsis)

import { useLocalSearchParams } from 'expo-router';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { z } from 'zod';

import { usePlayerContext } from '@/app-lib/player/PlayerContext';
import { PlayerTabFrame } from '@/app-lib/player/PlayerTabFrame';
import {
  getPlayerSeasonOptions,
  resolvePlayerSeasonKey,
} from '@/modules/player/common/competitionScope';
import { PlayerSynopsisTabScreen } from '@/modules/player/synopsis/screens/PlayerSynopsisTabScreen';

const Params = z.object({ id: z.string().min(1) });
const EMPTY_MESSAGE_COLOR = '#E0E0E0';

export default function PlayerSynopsisRoute() {
  const player = usePlayerContext();
  const { id } = useLocalSearchParams();
  const parsed = Params.safeParse({ id: Array.isArray(id) ? id[0] : (id ?? '') });
  const playerId = player?.playerId ?? (parsed.success ? parsed.data.id : '');
  const positionName = player?.playerData?.position?.name ?? undefined;
  const seasonName = useMemo(() => {
    const options = player?.competitionOptions ?? [];
    if (!options.length) return null;

    const selectedCompetitionId = player?.selectedCompetitionId ?? null;
    const selectedSeasonKey = resolvePlayerSeasonKey({
      options,
      selectedCompetitionId,
      selectedSeasonKey: player?.selectedSeasonKey ?? null,
    });
    return (
      getPlayerSeasonOptions({ options, selectedCompetitionId }).find(
        (option) => option.key === selectedSeasonKey,
      )?.label ?? null
    );
  }, [player?.competitionOptions, player?.selectedCompetitionId, player?.selectedSeasonKey]);

  return (
    <PlayerTabFrame>
      {playerId ? (
        <PlayerSynopsisTabScreen
          playerId={playerId}
          playerPositionName={positionName}
          competitionScope={player?.competitionScope}
          seasonName={seasonName}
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
