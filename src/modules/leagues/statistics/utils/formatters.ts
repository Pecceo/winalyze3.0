// File: src/modules/leagues/statistics/utils/formatters.ts
// Descrizione: Formatter riutilizzabili per valori e nomi nel modulo statistics.
// Responsabilità: Fornire funzioni di formattazione coerenti e sicure con fallback.

// Import helper/utilità (non-type first per rispettare lint ordering)
import { formatPlayerName as sharedFormat } from '@/shared/utils/format';

import type { CategoryField, TeamCategoryField } from '../services/schemas';

export type ValueFormatter = (v: number) => string;

// Formatter di default (fallback): numero intero come stringa
export const defaultFormatter: ValueFormatter = (x: number) => `${x}`;

// Dizionario formatter per ogni categoria
export const CATEGORY_FORMATTERS: Record<CategoryField, ValueFormatter> = {
  total_goals: (v) => `${v}`,
  total_assists: (v) => `${v}`,
  goal_assist_total: (v) => `${v}`,
  rating_avg: (v) => v.toFixed(1),
  minutes_played_avg: (v) => `${Math.round(v)}`,
  shots_total_avg: (v) => v.toFixed(1),
  shots_on_target_avg: (v) => v.toFixed(1),
  key_passes_avg: (v) => v.toFixed(1),
  successful_dribbles_avg: (v) => v.toFixed(1),
  fouls_avg: (v) => v.toFixed(1),
  fouls_drawn_avg: (v) => v.toFixed(1),
  tackles_avg: (v) => v.toFixed(1),
};

export const TEAM_CATEGORY_FORMATTERS: Record<TeamCategoryField, ValueFormatter> = {
  best_attack: (v) => `${Math.round(v)}`,
  best_defense: (v) => `${Math.round(v)}`,
  shots: (v) => v.toFixed(1),
  shots_on_target: (v) => v.toFixed(1),
  crosses: (v) => v.toFixed(1),
  corners: (v) => v.toFixed(1),
  tackles: (v) => v.toFixed(1),
  fouls: (v) => v.toFixed(1),
  yellow_cards: (v) => v.toFixed(1),
  red_cards: (v) => v.toFixed(1),
};

// Helper per ottenere un formatter con fallback
export function getCategoryFormatter(field: CategoryField | null | undefined): ValueFormatter {
  if (!field) return defaultFormatter;
  return CATEGORY_FORMATTERS[field] ?? defaultFormatter;
}

export function getTeamCategoryFormatter(
  field: TeamCategoryField | null | undefined,
): ValueFormatter {
  if (!field) return defaultFormatter;
  return TEAM_CATEGORY_FORMATTERS[field] ?? defaultFormatter;
}

// Wrapper sicuro per formattazione del nome giocatore
export function formatPlayerName(name: string): string {
  try {
    return sharedFormat(name);
  } catch {
    return name;
  }
}

export function compactPlayerName(name: string): string {
  const normalized = name.trim().replace(/\s+/g, ' ');
  const parts = normalized.split(' ').filter(Boolean);
  if (parts.length < 2 || /^[\p{L}\p{N}]\.$/u.test(parts[0] ?? '')) return normalized;

  const firstCharacter = Array.from(parts[0] ?? '')[0];
  const surname = parts.at(-1);
  if (!firstCharacter || !surname) return normalized;

  return `${firstCharacter.toLocaleUpperCase()}. ${surname}`;
}
