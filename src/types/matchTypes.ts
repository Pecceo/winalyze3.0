import { Tables } from './supabase';

// Type definitions for database entities
export type Team = Tables<'teams'>;
export type League = Tables<'leagues'>;
export type Fixture = Tables<'fixtures'>;

// Extended types for component usage
export interface MatchTeam {
  id: number;
  name: string;
  logo: string | null;
}

export interface MatchLeague {
  id: number;
  name: string;
  logo: string | null;
}

export interface Match extends Omit<Fixture, 'home_team_id' | 'away_team_id' | 'league_id'> {
  home_team: MatchTeam | null;
  away_team: MatchTeam | null;
  league: MatchLeague | null;
}

// Component props interfaces
export interface ErrorStateProps {
  onRetry: () => void;
}

export interface LeagueHeaderProps {
  league: MatchLeague | null;
  leagueId: string;
  isCollapsed: boolean;
  onToggle: () => void;
}

export interface MatchCardProps {
  match: Match;
  onPress: () => void;
}

// Hook return types
export interface UseSupabaseQueryReturn<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export interface UseDateUtilsReturn {
  formatMatchTime: (dateString: string) => string;
  getTodayString: () => string;
  getTomorrowString: () => string;
  formatDate: (dateString: string) => string;
  formatDateTime: (dateString: string) => string;
  isToday: (dateString: string) => boolean;
  isPast: (dateString: string) => boolean;
  isFuture: (dateString: string) => boolean;
}

export interface UseCollapsibleSectionsReturn {
  collapsedSections: Set<string>;
  toggleSection: (sectionId: string) => void;
  collapseSection: (sectionId: string) => void;
  expandSection: (sectionId: string) => void;
  isCollapsed: (sectionId: string) => boolean;
}
