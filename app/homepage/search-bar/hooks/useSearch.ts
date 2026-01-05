import { useState, useCallback } from "react";

import { getSupabaseClient } from "@/core/supabase";

import type { SearchResult } from "../types";

type TeamRow = { id: string | number; name?: string | null; logo?: string | null };
type PlayerRow = {
  id: string | number;
  display_name?: string | null;
  name?: string | null;
  image_path?: string | null;
};
type RefereeRow = { id: string | number; name?: string | null; image_path?: string | null };

export interface UseSearchReturn {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: SearchResult[];
  searching: boolean;
  performSearch: (query: string) => Promise<void>;
  clearSearch: () => void;
}

export const useSearch = (): UseSearchReturn => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const performSearch = useCallback(async (query: string) => {
    if (!query || query.length < 3) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    try {
      const supabaseClient = getSupabaseClient();
      if (!supabaseClient) {
        setSearchResults([]);
        return;
      }

      // Search teams
      const { data: teams, error: teamsError } = await supabaseClient
        .from("teams")
        .select("id, name, logo")
        .ilike("name", `%${query}%`)
        .limit(5);

      // Search players
      const { data: players, error: playersError } = await supabaseClient
        .from("players")
        .select("id, display_name, image_path")
        .ilike("display_name", `%${query}%`)
        .limit(5);

      // Search referees
      const { data: referees, error: refereesError } = await supabaseClient
        .from("referees")
        .select("id, name, image_path")
        .ilike("name", `%${query}%`)
        .limit(5);

      const results: SearchResult[] = [];

      // Add teams to results
      if (teams && !teamsError) {
        teams.forEach((team: TeamRow) => {
          results.push({
            id: String(team.id),
            name: team.name ?? "",
            image: team.logo ?? undefined,
            type: "team",
          });
        });
      }

      // Add players to results
      if (players && !playersError) {
        players.forEach((player: PlayerRow) => {
          results.push({
            id: String(player.id),
            name: player.display_name ?? player.name ?? "",
            image: player.image_path ?? undefined,
            type: "player",
          });
        });
      }

      // Add referees to results
      if (referees && !refereesError) {
        referees.forEach((referee: RefereeRow) => {
          results.push({
            id: String(referee.id),
            name: referee.name ?? "",
            image: referee.image_path ?? undefined,
            type: "referee",
          });
        });
      }

      setSearchResults(results);
    } catch (error) {
      console.error("Search error:", error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  }, []);

  const clearSearch = useCallback(() => {
    setSearchQuery("");
    setSearchResults([]);
    setSearching(false);
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    searchResults,
    searching,
    performSearch,
    clearSearch,
  };
};

export default {};
