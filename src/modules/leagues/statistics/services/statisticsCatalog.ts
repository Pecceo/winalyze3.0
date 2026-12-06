export type StatisticsArea = 'teams' | 'players';
export type StatisticsGroup = 'attack' | 'defense' | 'discipline' | 'play';
export type StatisticsMeasure = 'total' | 'average' | 'per90';
export type StatisticsMetric = {
  id: string;
  area: StatisticsArea;
  group: StatisticsGroup;
  title: string;
  description: string;
  icon: string;
  field: string;
  denominator?: string | undefined;
  kind: 'count' | 'percent' | 'rating' | 'minutes';
  direction: 'asc' | 'desc';
};

const team = (
  id: string,
  title: string,
  field: string,
  group: StatisticsGroup,
  icon: string,
  direction: 'asc' | 'desc' = 'desc',
  kind: StatisticsMetric['kind'] = 'count',
): StatisticsMetric => ({
  id,
  area: 'teams',
  title,
  field,
  group,
  icon,
  direction,
  kind,
  description:
    kind === 'percent'
      ? 'Percentuale media nelle partite giocate'
      : `Totale e media ${title.toLocaleLowerCase('it')}`,
});
const player = (
  id: string,
  title: string,
  field: string,
  group: StatisticsGroup,
  icon: string,
  kind: StatisticsMetric['kind'] = 'count',
  denominator?: string,
): StatisticsMetric => ({
  id,
  area: 'players',
  title,
  field,
  group,
  icon,
  kind,
  denominator,
  direction: 'desc',
  description:
    kind === 'percent'
      ? 'Percentuale sul totale dei tentativi'
      : kind === 'rating'
        ? 'Valutazione media del provider'
        : `Totale e media ${title.toLocaleLowerCase('it')}`,
});

// Every category remains accessible. Availability is determined by the returned
// data, never by a certification flag or a minimum number of appearances.
export const STATISTICS_CATALOG: readonly StatisticsMetric[] = [
  team('team_goals_for', 'Gol fatti', 'goals', 'attack', 'football-outline'),
  team('team_shots', 'Tiri effettuati', 'shots', 'attack', 'locate-outline'),
  team('team_shots_on_target', 'Tiri in porta', 'shots_on_target', 'attack', 'grid-outline'),
  team('team_crosses', 'Cross', 'total_crosses', 'attack', 'shuffle-outline'),
  team('team_corners', 'Calci d’angolo', 'corners', 'attack', 'flag-outline'),
  team('team_xg', 'Gol attesi (xG)', 'expected_goals', 'attack', 'trending-up-outline'),
  team('team_goals_against', 'Gol subiti', 'against_goals', 'defense', 'shield-outline', 'asc'),
  team('team_shots_against', 'Tiri subiti', 'against_shots', 'defense', 'locate-outline', 'asc'),
  team(
    'team_sot_against',
    'Tiri in porta subiti',
    'against_shots_on_target',
    'defense',
    'grid-outline',
    'asc',
  ),
  team(
    'team_corners_against',
    'Corner concessi',
    'against_corners',
    'defense',
    'flag-outline',
    'asc',
  ),
  team('team_tackles', 'Contrasti', 'tackles', 'defense', 'shield-checkmark-outline'),
  team('team_saves', 'Parate', 'saves', 'defense', 'hand-left-outline'),
  team('team_interceptions', 'Intercetti', 'interceptions', 'defense', 'swap-horizontal-outline'),
  team('team_fouls', 'Falli fatti', 'fouls', 'discipline', 'warning-outline'),
  team('team_fouls_drawn', 'Falli subiti', 'against_fouls', 'discipline', 'bandage-outline'),
  team('team_yellows', 'Cartellini gialli', 'yellow_cards', 'discipline', 'copy-outline'),
  team('team_reds', 'Cartellini rossi', 'red_cards', 'discipline', 'copy-outline'),
  team(
    'team_possession',
    'Possesso palla',
    'possession',
    'play',
    'pie-chart-outline',
    'desc',
    'percent',
  ),
  team('team_passes', 'Passaggi', 'passes', 'play', 'git-network-outline'),
  team(
    'team_accurate_passes',
    'Passaggi riusciti',
    'accurate_passes',
    'play',
    'checkmark-circle-outline',
  ),
  player('player_goals', 'Gol', 'total_goals', 'attack', 'football-outline'),
  player('player_assists', 'Assist', 'total_assists', 'attack', 'arrow-forward-circle-outline'),
  player('player_ga', 'Gol + assist', 'goal_assist', 'attack', 'add-circle-outline'),
  player('player_shots', 'Tiri effettuati', 'total_shots_total', 'attack', 'locate-outline'),
  player('player_sot', 'Tiri in porta', 'total_shots_on_target', 'attack', 'grid-outline'),
  player('player_key_passes', 'Passaggi chiave', 'total_key_passes', 'attack', 'key-outline'),
  player(
    'player_dribbles',
    'Dribbling riusciti',
    'total_successful_dribbles',
    'attack',
    'shuffle-outline',
  ),
  player('player_xg', 'Gol attesi (xG)', 'total_expected_goals', 'attack', 'trending-up-outline'),
  player(
    'player_xa',
    'Assist attesi (xA)',
    'total_expected_assists',
    'attack',
    'trending-up-outline',
  ),
  player('player_tackles', 'Contrasti', 'total_tackles', 'defense', 'shield-checkmark-outline'),
  player(
    'player_interceptions',
    'Intercetti',
    'total_interceptions',
    'defense',
    'swap-horizontal-outline',
  ),
  player('player_clearances', 'Spazzate', 'total_clearances', 'defense', 'arrow-up-outline'),
  player('player_saves', 'Parate', 'total_saves', 'defense', 'hand-left-outline'),
  player('player_duels', 'Duelli', 'total_total_duels', 'defense', 'people-outline'),
  player('player_duels_won', 'Duelli vinti', 'total_duels_won', 'defense', 'trophy-outline'),
  player(
    'player_duels_pct',
    'Duelli vinti %',
    'total_duels_won',
    'defense',
    'pie-chart-outline',
    'percent',
    'total_total_duels',
  ),
  player('player_aerials', 'Duelli aerei', 'total_aerials', 'defense', 'arrow-up-circle-outline'),
  player(
    'player_aerials_won',
    'Duelli aerei vinti',
    'total_aerials_won',
    'defense',
    'trophy-outline',
  ),
  player(
    'player_aerials_pct',
    'Duelli aerei vinti %',
    'total_aerials_won',
    'defense',
    'pie-chart-outline',
    'percent',
    'total_aerials',
  ),
  player('player_fouls', 'Falli fatti', 'total_fouls', 'discipline', 'warning-outline'),
  player(
    'player_fouls_drawn',
    'Falli subiti',
    'total_fouls_drawn',
    'discipline',
    'bandage-outline',
  ),
  player('player_yellows', 'Cartellini gialli', 'total_yellow_cards', 'discipline', 'copy-outline'),
  player('player_reds', 'Cartellini rossi', 'total_red_cards', 'discipline', 'copy-outline'),
  player('player_rating', 'Valutazione', 'rating_avg', 'play', 'star-outline', 'rating'),
  player(
    'player_minutes',
    'Minuti giocati',
    'total_minutes_played',
    'play',
    'time-outline',
    'minutes',
  ),
  player('player_passes', 'Passaggi', 'total_passes', 'play', 'git-network-outline'),
  player(
    'player_accurate_passes',
    'Passaggi riusciti',
    'total_accurate_passes',
    'play',
    'checkmark-circle-outline',
  ),
  player(
    'player_passes_pct',
    'Precisione passaggi',
    'total_accurate_passes',
    'play',
    'pie-chart-outline',
    'percent',
    'total_passes',
  ),
];

export const STATISTICS_GROUPS = [
  {
    id: 'attack',
    title: 'Attacco',
    subtitle: 'Produzione offensiva e pericolosità',
    icon: 'football-outline',
    color: '#00E58A',
  },
  {
    id: 'defense',
    title: 'Difesa',
    subtitle: 'Solidità difensiva e concessioni',
    icon: 'shield-outline',
    color: '#08C6E0',
  },
  {
    id: 'discipline',
    title: 'Disciplina',
    subtitle: 'Falli e sanzioni disciplinari',
    icon: 'layers-outline',
    color: '#E8B83D',
  },
  {
    id: 'play',
    title: 'Gioco e rendimento',
    subtitle: 'Gestione del pallone e prestazioni',
    icon: 'stats-chart-outline',
    color: '#95A8F5',
  },
] as const;

export function metricMeasures(metric: StatisticsMetric): StatisticsMeasure[] {
  if (metric.kind === 'percent' || metric.kind === 'rating') return ['average'];
  if (metric.area === 'teams' || metric.kind === 'minutes') return ['total', 'average'];
  return ['total', 'average', 'per90'];
}
