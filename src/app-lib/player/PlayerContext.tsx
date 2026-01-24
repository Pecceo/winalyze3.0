import React, { createContext, useContext } from 'react';

export type PlayerData = {
  id: string | number;
  image_path?: string;
  display_name: string;
  captain?: boolean;
  country?: { flag_image?: string; name?: string } | null;
  position?: { name?: string } | null;
  detailed_position?: { name?: string } | null;
  jersey?: string | number | null;
  date_of_birth?: string | null;
  start?: string | null;
  end?: string | null;
  height?: number | null;
  weight?: number | null;
  team?: {
    id?: string | number;
    logo?: string | null;
    name?: string | null;
    shortCode?: string | null;
    primaryColor?: string | null;
    textColor?: string | null;
  } | null;
};

export type PlayerContextValue = {
  playerId: string;
  playerData: PlayerData | null;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: PlayerContextValue;
}) {
  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayerContext() {
  return useContext(PlayerContext);
}
