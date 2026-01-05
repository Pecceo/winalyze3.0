// League types
export type ViewMode = "generale" | "casa" | "trasferta";

export interface Team {
  id: string;
  name: string;
  logo: string;
}

export interface TeamStats {
  team_id: string;
  league_id: string;
  avg_possession: number;
  avg_shots_for: number;
  avg_shots_against: number;
  avg_shots_on_target_for: number;
  avg_shots_on_target_against: number;
  avg_shots_off_for: number;
  avg_shots_off_against: number;
  avg_shots_inside_for: number;
  avg_shots_inside_against: number;
  avg_shots_outside_for: number;
  avg_shots_outside_against: number;
  avg_shots_blocked_for: number;
  avg_shots_blocked_against: number;
  avg_corners_for: number;
  avg_corners_against: number;
  avg_fouls_for: number;
  avg_fouls_against: number;
  avg_offsides_for: number;
  avg_offsides_against: number;
  avg_saves_for: number;
  avg_saves_against: number;
  avg_tackles_for: number;
  avg_tackles_against: number;
  avg_interceptions_for: number;
  avg_interceptions_against: number;
  avg_yellow_cards_for: number;
  avg_yellow_cards_against: number;
  avg_red_cards_for: number;
  avg_red_cards_against: number;
  team?: {
    id: string;
    name: string;
    logo: string;
  };
}

export interface LeagueData {
  id: string;
  name: string;
  country: string;
  logo: string | null;
  countryFlag: string | null;
}

export interface Standing {
  team_id: string;
  points: number;
  played: number;
  won: number;
  draw: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  form?: string;
  goalDifference: number;
  team?: {
    id: string;
    name: string;
    logo: string;
  };
}

// Dummy default export to prevent Expo Router from treating this as a route
export default function LeagueTypes() {
  return null;
}
