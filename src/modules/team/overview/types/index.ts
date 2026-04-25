// File: src/modules/team/overview/types/index.ts
import type { TeamStats } from '@/modules/leagues/performance/services/schemas';

import { FixtureRowSchema, InsightItemSchema } from '../services/schemas';
import type { PerformanceStatKey } from '../services/teamOverviewFacts';

export type FixtureRow = ReturnType<typeof FixtureRowSchema.parse>;
export type InsightItem = ReturnType<typeof InsightItemSchema.parse>;

export type FormSummary = {
  results: Array<'W' | 'D' | 'L'>;
  wins: number;
  draws: number;
  losses: number;
};

export type PerformanceHighlight = {
  key: keyof TeamStats & PerformanceStatKey;
  label: string;
  position: number;
  total: number;
  value: number;
  direction: 'top' | 'bottom';
  format: 'percent' | 'number';
};

export type PlayerLeaderMetric = 'goals' | 'assists' | 'rating';

export type PlayerLeader = {
  id: string;
  name: string;
  displayName?: string | null;
  photo?: string | null;
  metric: PlayerLeaderMetric;
  value: number;
  matchesPlayed: number;
};

export type PlayerLeaders = {
  goals: PlayerLeader | null;
  assists: PlayerLeader | null;
  rating: PlayerLeader | null;
};
