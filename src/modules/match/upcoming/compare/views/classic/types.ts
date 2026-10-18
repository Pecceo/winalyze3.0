import type { ComboChanceMarketOption, ComboMarketOption } from '@/modules/match/upcoming/classic';
import type {
  ClassicComboChanceMarketKey,
  ClassicComboMarketKey,
  ClassicMarketKey,
} from '@/shared/markets/types';

export type TeamInfo = { name: string; logo: string };

export type ClassicCompareViewProps = {
  homeTeamId: string;
  awayTeamId: string;
  leagueId: string;
  seasonId?: string | number | null;
  fixtureId?: string | number | null;
  homeTeam: TeamInfo;
  awayTeam: TeamInfo;
};

export type UoPeriod = 'full' | 'first_half';

export type MarketOption = {
  key: ClassicMarketKey;
  title: string;
  storyTop: string;
  storyBottom?: string;
};

export type ComboMarketKey = ClassicComboMarketKey;
export type ComboChanceMarketKey = ClassicComboChanceMarketKey;
export type ComboOption = ComboMarketOption;
export type ComboChanceOption = ComboChanceMarketOption;
