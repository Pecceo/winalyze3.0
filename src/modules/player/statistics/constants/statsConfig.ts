// File: src/modules/player/statistics/constants/statsConfig.ts
// Descrizione: Configurazione delle sezioni e campi per la tabella statistiche giocatore.
// Responsabilità: Centralizzare label, formati e direzione per ranking/top20.

import type { PlayerStatsRow, Suffix } from '../types';

export const FIELD_LABEL_FALLBACKS = {
  shots_total: 'Tiri Totali',
  shots_on_target: 'Tiri in Porta',
  shots_off_target: 'Tiri fuori',
  key_passes: 'Passaggi chiave',
  accurate_passes: 'Passaggi riusciti',
  accurate_passes_percentage: 'Precisione passaggi',
  passes: 'Passaggi',
  passes_in_final_third: 'Passaggi terzo finale',
  dribble_attemps: 'Dribbling tentati',
  successful_dribbles: 'Dribbling riusciti',
  dribbled_past: 'Dribbling subiti',
  interceptions: 'Intercetti',
  tackles: 'Contrasti',
  tackles_won: 'Contrasti vinti',
  tackles_won_percentage: 'Contrasti vinti %',
  total_duels: 'Duelli totali',
  duels_won: 'Duelli vinti',
  duels_lost: 'Duelli persi',
  areals_won: 'Duelli aerei vinti',
  areals_lost: 'Duelli aerei persi',
  areals_won_percentage: 'Duelli aerei vinti %',
  fouls: 'Falli',
  fouls_drawn: 'Falli subiti',
  long_balls: 'Lanci lunghi',
  long_balls_won: 'Lanci lunghi riusciti',
  long_balls_percentage: 'Lanci lunghi %',
  backward_passes: 'Retropassaggi',
  possession_lost: 'Palle perse',
  ball_recovery: 'Palle recuperate',
  saves: 'Parate',
} as const;

export const SECTION_TITLE_FALLBACKS = {
  offensive: 'Offensiva',
  passing: 'Passaggi',
  duels: 'Duelli',
  defense: 'Difesa',
  goalkeeper: 'Portiere',
} as const;

export type FieldKey = keyof typeof FIELD_LABEL_FALLBACKS;
export type SectionKey = keyof typeof SECTION_TITLE_FALLBACKS;
export type FormatKind = 'number' | 'percent';
export type StatDirection = 'higher' | 'lower';

export type FieldConfig = {
  key: FieldKey;
  format: FormatKind;
  direction?: StatDirection;
};

export const SECTION_CONFIG: Array<{ key: SectionKey; items: FieldConfig[] }> = [
  {
    key: 'offensive',
    items: [
      { key: 'shots_total', format: 'number' },
      { key: 'shots_on_target', format: 'number' },
      { key: 'shots_off_target', format: 'number' },
      { key: 'key_passes', format: 'number' },
      { key: 'accurate_passes', format: 'number' },
      { key: 'accurate_passes_percentage', format: 'percent' },
      { key: 'passes', format: 'number' },
      { key: 'passes_in_final_third', format: 'number' },
      { key: 'dribble_attemps', format: 'number' },
      { key: 'successful_dribbles', format: 'number' },
      { key: 'dribbled_past', format: 'number', direction: 'lower' },
      { key: 'interceptions', format: 'number' },
      { key: 'tackles', format: 'number' },
      { key: 'tackles_won', format: 'number' },
      { key: 'tackles_won_percentage', format: 'percent' },
      { key: 'total_duels', format: 'number' },
      { key: 'duels_won', format: 'number' },
      { key: 'duels_lost', format: 'number', direction: 'lower' },
      { key: 'areals_won', format: 'number' },
      { key: 'areals_lost', format: 'number', direction: 'lower' },
      { key: 'areals_won_percentage', format: 'percent' },
      { key: 'fouls', format: 'number', direction: 'lower' },
      { key: 'fouls_drawn', format: 'number' },
      { key: 'long_balls', format: 'number' },
      { key: 'long_balls_won', format: 'number' },
      { key: 'long_balls_percentage', format: 'percent' },
      { key: 'backward_passes', format: 'number', direction: 'lower' },
      { key: 'possession_lost', format: 'number', direction: 'lower' },
      { key: 'ball_recovery', format: 'number' },
    ],
  },
  {
    key: 'passing',
    items: [
      { key: 'accurate_passes', format: 'number' },
      { key: 'accurate_passes_percentage', format: 'percent' },
      { key: 'passes', format: 'number' },
      { key: 'passes_in_final_third', format: 'number' },
      { key: 'long_balls', format: 'number' },
      { key: 'long_balls_won', format: 'number' },
      { key: 'long_balls_percentage', format: 'percent' },
      { key: 'backward_passes', format: 'number', direction: 'lower' },
    ],
  },
  {
    key: 'duels',
    items: [
      { key: 'total_duels', format: 'number' },
      { key: 'duels_won', format: 'number' },
      { key: 'duels_lost', format: 'number', direction: 'lower' },
      { key: 'areals_won', format: 'number' },
      { key: 'areals_lost', format: 'number', direction: 'lower' },
      { key: 'areals_won_percentage', format: 'percent' },
    ],
  },
  {
    key: 'defense',
    items: [
      { key: 'interceptions', format: 'number' },
      { key: 'tackles', format: 'number' },
      { key: 'tackles_won', format: 'number' },
      { key: 'tackles_won_percentage', format: 'percent' },
      { key: 'fouls', format: 'number', direction: 'lower' },
      { key: 'fouls_drawn', format: 'number' },
      { key: 'possession_lost', format: 'number', direction: 'lower' },
      { key: 'ball_recovery', format: 'number' },
    ],
  },
];

export const GOALKEEPER_FIELDS: FieldConfig[] = [{ key: 'saves', format: 'number' }];

export function buildRankFields(suffix: Suffix, isGoalkeeper: boolean) {
  const fields: FieldConfig[] = SECTION_CONFIG.flatMap((section) => section.items);
  const unique = new Map<FieldKey, FieldConfig>();
  fields.forEach((field) => {
    if (!unique.has(field.key)) unique.set(field.key, field);
  });
  if (isGoalkeeper) {
    GOALKEEPER_FIELDS.forEach((field) => {
      if (!unique.has(field.key)) unique.set(field.key, field);
    });
  }
  return Array.from(unique.values()).map((field) => ({
    key: `${field.key}${suffix}` as keyof PlayerStatsRow,
    direction: field.direction ?? 'higher',
  }));
}
