export type StatMarketMeta = { base?: string; leagueKey?: string; count: boolean };
export type StatMarketId =
  | 'shotsTotal'
  | 'shotsOnTarget'
  | 'fouls'
  | 'tackles'
  | 'offsides'
  | 'corners'
  | 'yellowCards'
  | 'redCards'
  | 'saves'
  | 'possession';

// Mappa categoria -> campo TeamStats base, chiave media-lega e se è un conteggio (per O/U).
export const STAT_MARKET_META: Record<StatMarketId, StatMarketMeta> = {
  shotsTotal: { base: 'avg_shots', leagueKey: 'shots', count: true },
  shotsOnTarget: { base: 'avg_shots_on_target', leagueKey: 'shots_on_target', count: true },
  fouls: { base: 'avg_fouls', leagueKey: 'fouls', count: true },
  tackles: { base: 'avg_tackles', leagueKey: 'tackles', count: true },
  offsides: { base: 'avg_offsides', leagueKey: 'offsides', count: true },
  corners: { base: 'avg_corners', leagueKey: 'corners', count: true },
  yellowCards: { base: 'avg_yellow_cards', leagueKey: 'cards', count: true },
  redCards: { base: 'avg_red_cards', count: true },
  saves: { base: 'avg_saves', count: true },
  possession: { count: false },
};
