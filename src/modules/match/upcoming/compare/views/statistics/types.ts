import type { ImageStyle, ViewStyle } from 'react-native';

import type {
  LeagueComparison,
  OverUnder,
} from '@/modules/match/upcoming/compare/utils/statMarkets';

export type TeamInfo = { name: string; logo: string };

export type StatisticsCompareViewProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  fixtureId?: string | number | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
  showClassicFallbackNotice?: boolean;
};

export type CategoryExpected = {
  home: number;
  away: number;
  match: number;
  formatValue?: (value: number) => string;
};

export type CompareCategory = {
  id: string;
  title: string;
  image: number;
  expected: CategoryExpected | null;
  ou?: OverUnder | null;
  league?: LeagueComparison | null;
};

export type CompareStoryStyles = {
  storyButton: ViewStyle;
  storyButtonActive: ViewStyle;
  storyButtonPressed: ViewStyle;
  storyImage: ImageStyle;
  storyInner: ViewStyle;
};
