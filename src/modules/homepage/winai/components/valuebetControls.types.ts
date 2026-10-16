import type {
  WinAiLeagueFilter,
  WinAiOddsRangeFilter,
  WinAiTimeRangeFilter,
  WinAiValueFilter,
  WinAiValuebetSort,
} from '../services/valuebetFilters';

export type ValuebetOption<T extends string> = {
  flagUri?: string;
  key: T;
  label: string;
  timestamp?: number;
};

export type ValuebetFilterCategory = 'league' | 'odds' | 'time' | 'value';
export type ValuebetOpenMenu = 'filter' | 'sort' | null;

export type ValuebetControlsProps = {
  dateOptions: ValuebetOption<WinAiTimeRangeFilter>[];
  hasActiveFilters: boolean;
  league: WinAiLeagueFilter;
  leagueFlags: Record<string, string>;
  leagues: string[];
  oddsRange: WinAiOddsRangeFilter;
  onLeagueChange: (value: WinAiLeagueFilter) => void;
  onOddsRangeChange: (value: WinAiOddsRangeFilter) => void;
  onReset: () => void;
  onSortChange: (value: WinAiValuebetSort) => void;
  onTimeRangeChange: (value: WinAiTimeRangeFilter) => void;
  onValueChange: (value: WinAiValueFilter) => void;
  sort: WinAiValuebetSort;
  timeRange: WinAiTimeRangeFilter;
  value: WinAiValueFilter;
};
