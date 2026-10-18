import { router } from 'expo-router';
import React, { useMemo } from 'react';

import { track } from '@/core/analytics';
import { PlayerStatsModal } from '@/modules/match/completed/formations/components/PlayerStatsModal';
import { usePlayerMatchStats } from '@/modules/match/completed/formations/hooks/usePlayerMatchStats';
import type { TPlayerMatchStatsRow } from '@/modules/match/completed/formations/services/schemas';

type Props = {
  fixtureId: string | number;
  playerId: string | number;
  playerName?: string | null;
  playerImage?: string | null;
  onClose: () => void;
};

export function ResearchPlayerMatchStatsModal({
  fixtureId,
  playerId,
  playerName,
  playerImage,
  onClose,
}: Props) {
  const playerStatsQuery = usePlayerMatchStats({ fixtureId, playerId });
  const modalStats = useMemo(() => {
    const first: TPlayerMatchStatsRow | null = Array.isArray(playerStatsQuery.data)
      ? (playerStatsQuery.data[0] ?? null)
      : null;
    return first;
  }, [playerStatsQuery.data]);

  const onOpenProfile = () => {
    track('Leagues.Research.Navigate.Player', { playerId });
    router.push(`/player/${playerId}`);
  };

  return (
    <PlayerStatsModal
      visible
      onClose={onClose}
      onOpenProfile={onOpenProfile}
      {...(playerName ? { playerName } : {})}
      {...(playerImage ? { playerImage } : {})}
      {...(modalStats ? { stats: modalStats } : {})}
    />
  );
}
