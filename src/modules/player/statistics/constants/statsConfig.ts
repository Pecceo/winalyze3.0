// File: src/modules/player/statistics/constants/statsConfig.ts
// Descrizione: Configurazione delle sezioni e campi per la tabella statistiche giocatore.
// Responsabilità: Esporre il catalogo condiviso con tipi adatti a ranking/top20.

import {
  PLAYER_GOALKEEPER_STAT_FIELDS,
  PLAYER_STAT_LABEL_FALLBACKS,
  PLAYER_STAT_SECTIONS,
  PLAYER_STAT_SECTION_TITLE_FALLBACKS,
  type PlayerStatDirection,
  type PlayerStatFieldConfig,
  type PlayerStatFieldKey,
  type PlayerStatFormatKind,
  type PlayerStatSectionKey,
} from '@/modules/player/common/playerStatsCatalog';

import type { PlayerStatsRow, Suffix } from '../types';

export const FIELD_LABEL_FALLBACKS = PLAYER_STAT_LABEL_FALLBACKS;
export const SECTION_TITLE_FALLBACKS = PLAYER_STAT_SECTION_TITLE_FALLBACKS;
export const SECTION_CONFIG = PLAYER_STAT_SECTIONS;
export const GOALKEEPER_FIELDS = PLAYER_GOALKEEPER_STAT_FIELDS;

export type FieldKey = PlayerStatFieldKey;
export type SectionKey = PlayerStatSectionKey;
export type FormatKind = PlayerStatFormatKind;
export type StatDirection = PlayerStatDirection;
export type FieldConfig = PlayerStatFieldConfig;

export function buildRankFields(suffix: Suffix, isGoalkeeper: boolean) {
  const fields: FieldConfig[] = SECTION_CONFIG.flatMap((section) => section.items).filter(
    (field) => isGoalkeeper || !field.goalkeeperOnly,
  );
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
