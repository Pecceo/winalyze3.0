// File: src/modules/leagues/quotes/i18n/keys.ts
// Descrizione: Tipizzazione delle chiavi i18n del modulo leagues/quotes.
// Responsabilità: Fornire union type e helper per evitare typo e garantire refactor sicuro.
// Utilizzo: import { tq, QUOTES_I18N_NAMESPACE, type QuoteI18nKey } from './keys';

const QUOTES_I18N_NAMESPACE = 'leagues.quotes' as const;
export { QUOTES_I18N_NAMESPACE };

// Segmenti di sotto-namespace
const BASE_KEYS = [
  'card.matchTitle',
  'card.categoryTitle',
  'card.marketTitle',
  'card.tapToChoose',
  'card.locked',
  'card.editCta',
  'selectMatch',
  'emptyMatches',
  'emptyMarkets',
  'emptyMarketsSubtitle',
  'retry',
  'oddsListTitle',
  'emptyOdds',
  'emptyOddsSubtitle',
  'selectTeam',
  'emptyTeams',
  'emptyTeamsSubtitle',
  'selectCategory',
  'selectPlayer',
  'emptyPlayers',
  'emptyPlayersSubtitle',
  'emptyPlayersFiltered',
  'emptyPlayersFilteredSubtitle',
  'all',
  'filterPositionPrefix',
  'filterAllPositions',
  'filterQuotePrefix',
  'selectStat',
  'selectBetType',
  'bookmakers',
  'emptyBookmakers',
  'emptyBookmakersSubtitle',
  'bestBookmakerBadge',
  'resetAllA11y',
  'resetAllTitle',
  'resetAllDescription',
  'cancel',
  'resetConfirm',
  'resetAllCta',
] as const;

const ERROR_KEYS = ['error.generic'] as const;

const POSITION_KEYS = [
  'positions.goalkeepers',
  'positions.defenders',
  'positions.midfielders',
  'positions.forwards',
] as const;

const CATEGORY_KEYS = ['categories.partita', 'categories.squadra', 'categories.giocatore'] as const;

const BET_TYPE_KEYS = ['betTypes.1x2', 'betTypes.underOver'] as const;

const LABEL_KEYS = ['label.linea'] as const;
const ODDS_KEYS = [
  'odds.probability',
  'odds.expand',
  'odds.collapse',
  'odds.compareCount',
] as const;

const LINE_KEYS = ['line.label'] as const;
const VALUE_KEYS = ['value.badge'] as const;
const PLAYER_KEYS = ['player.search', 'player.more'] as const;

const STAT_KEYS = [
  'stats.tiri',
  'stats.tiriInPorta',
  'stats.falliCommessi',
  'stats.falliSubiti',
  'stats.cartellini',
  'stats.fuorigioco',
  'stats.parate',
  'stats.contrasti',
  'stats.falli',
  'stats.calciDAngolo',
] as const;

const BREADCRUMB_KEYS = [
  'breadcrumb.match',
  'breadcrumb.category',
  'breadcrumb.team',
  'breadcrumb.player',
  'breadcrumb.stat',
  'breadcrumb.betType',
  'breadcrumb.filter',
] as const;

const GUARD_KEYS = [
  'guards.stepNotRelevant',
  'guards.matchMissing',
  'guards.categoryMissing',
  'guards.teamMissing',
  'guards.playerMissing',
  'guards.statMissing',
  'guards.betTypeMissing',
] as const;

const A11Y_KEYS = [
  'a11y.playerPrefix',
  'a11y.rolePrefix',
  'a11y.bookmakerPrefix',
  'a11y.linePrefix',
  'a11y.oddPrefix',
  'a11y.bestBookmakerPrefix',
] as const;

// Union completa delle parti relative alle chiavi del modulo quotes.
export type QuoteI18nSuffixKey =
  | (typeof BASE_KEYS)[number]
  | (typeof ERROR_KEYS)[number]
  | (typeof POSITION_KEYS)[number]
  | (typeof CATEGORY_KEYS)[number]
  | (typeof BET_TYPE_KEYS)[number]
  | (typeof LABEL_KEYS)[number]
  | (typeof ODDS_KEYS)[number]
  | (typeof LINE_KEYS)[number]
  | (typeof VALUE_KEYS)[number]
  | (typeof PLAYER_KEYS)[number]
  | (typeof STAT_KEYS)[number]
  | (typeof BREADCRUMB_KEYS)[number]
  | (typeof GUARD_KEYS)[number]
  | (typeof A11Y_KEYS)[number];

export type QuoteI18nKey = QuoteI18nSuffixKey;

// Liste aggregate (se servono per generazioni dinamiche o validazioni runtime)
export const QUOTE_I18N_SUFFIX_KEYS: ReadonlyArray<QuoteI18nSuffixKey> = [
  ...BASE_KEYS,
  ...ERROR_KEYS,
  ...POSITION_KEYS,
  ...CATEGORY_KEYS,
  ...BET_TYPE_KEYS,
  ...LABEL_KEYS,
  ...ODDS_KEYS,
  ...LINE_KEYS,
  ...VALUE_KEYS,
  ...PLAYER_KEYS,
  ...STAT_KEYS,
  ...BREADCRUMB_KEYS,
  ...GUARD_KEYS,
  ...A11Y_KEYS,
];
export const QUOTE_I18N_KEYS: ReadonlyArray<QuoteI18nKey> = QUOTE_I18N_SUFFIX_KEYS;

// Helper di traduzione typed. Richiede che esista una funzione t globale / contestuale.
// Iniettare dipendenza (per testabilità) invece di import diretto se necessario.
export function tq(
  t: (key: string, fallback?: string) => string,
  key: QuoteI18nKey,
  fallback?: string,
): string {
  return t(key, fallback);
}

// Contract rapido:
// Input: funzione di traduzione e chiave QuoteI18nKey.
// Output: stringa localizzata. Errori: nessuno runtime (chiavi validate da union); per chiave mancante dipende dal comportamento di t.
