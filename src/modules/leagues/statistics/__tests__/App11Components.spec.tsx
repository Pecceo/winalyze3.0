import { ThemeProvider } from '@shopify/restyle';
import { fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import { baseTheme } from '@/core/theme/theme';

import { App11FilterPanel, type App11FilterPanelCopy } from '../components/App11FilterPanel';
import { App11Leaderboard } from '../components/App11Leaderboard';
import { App11MetricCatalog, type App11MetricCatalogCopy } from '../components/App11MetricCatalog';
import {
  App11MetricDetailSheet,
  type App11MetricDetail,
  type App11MetricDetailSheetCopy,
} from '../components/App11MetricDetailSheet';
import {
  applyApp11Availability,
  APP11_METRIC_DEFINITIONS,
  getApp11Catalog,
} from '../services/app11Catalog';
import type { App11LeaderboardRow } from '../services/app11Leaderboard';

const metricCopy: App11MetricCatalogCopy = {
  teamsTitle: 'Statistiche squadre',
  playersTitle: 'Statistiche giocatori',
  seasonSubtitle: (season) => `Stagione completa · ${season}`,
  searchAccessibilityLabel: 'Cerca una statistica',
  searchPlaceholder: 'Cerca una statistica…',
  groupLabels: { attack: 'Attacco', defense: 'Difesa' },
  metrics: {
    team_goals_for: { title: 'Gol fatti', description: 'Gol segnati nella stagione.' },
    team_goals_against: { title: 'Gol subiti', description: 'Gol concessi nella stagione.' },
    player_goals: { title: 'Gol', description: 'Gol personali verificati.' },
  },
  available: 'Disponibile',
  partial: 'Parziale',
  unavailable: 'Non disponibile',
  unavailableReason: 'Fonte e copertura non certificate.',
  otherUnavailable: 'Altre statistiche non disponibili',
  noSearchResults: 'Nessuna statistica corrisponde alla ricerca.',
  noMetrics: 'Nessuna metrica certificata disponibile.',
  loading: 'Caricamento statistiche…',
  error: 'Non è stato possibile caricare il catalogo.',
  retry: 'Riprova',
};

const leaderboardCopy = {
  rank: (rank: number) => `Posizione ${rank}`,
  classified: 'Classificato',
  provisional: 'Provvisorio',
  partial: 'Disponibilità parziale',
  partialPodium: 'Podio parziale',
  empty: 'Nessun risultato.',
  unavailable: 'Non disponibile.',
  allZeroPodiumSuppressed: 'Il podio non è mostrato perché tutti i valori sono zero.',
  retry: 'Riprova',
  loadMore: 'Mostra altri',
  loading: 'Caricamento…',
  sampleFilters: { all: 'Tutti', classified: 'Classificati', provisional: 'Provvisori' },
  sampleFilterAccessibility: 'Filtra per campione',
  searchAccessibilityLabel: 'Cerca nella classifica',
  searchPlaceholder: 'Cerca un partecipante…',
};

const filterCopy: App11FilterPanelCopy = {
  title: 'Filtri',
  activeSummary: (count) => `${count} attivi`,
  roleLabel: 'Ruolo',
  clubLabel: 'Squadra',
  venueLabel: 'Sede',
  allRoles: 'Tutti i ruoli',
  allClubs: 'Tutte le squadre',
  clear: 'Cancella filtri',
  venueOptions: { all: 'Tutte', home: 'Casa', away: 'Trasferta' },
};

const detailCopy: App11MetricDetailSheetCopy = {
  close: 'Chiudi',
  rank: (rank) => `Posizione ${rank}`,
  sampleStatus: {
    classified: 'Classificato',
    provisional: 'Provvisorio',
    unavailable: 'Non disponibile',
  },
  coverage: 'Copertura',
  formula: 'Formula',
  benchmark: 'Media lega',
  matchesTitle: 'Dettagli per gara',
  emptyMatches: 'Nessuna gara disponibile.',
  matchAction: (opponent) => `Apri partita contro ${opponent}`,
  profile: 'Apri profilo',
  explorePlayers: 'Esplora giocatori',
  loading: 'Caricamento…',
  loadMore: 'Mostra altre gare',
  retry: 'Riprova',
  error: 'Le gare non sono disponibili.',
};

function renderWithTheme(node: React.ReactElement) {
  return render(<ThemeProvider theme={baseTheme}>{node}</ThemeProvider>);
}

describe('App11MetricCatalog', () => {
  it('shows localized search results, availability and disabled unavailable metrics', () => {
    const onSelectMetric = jest.fn();
    const onSearchChange = jest.fn();
    const metrics = applyApp11Availability(getApp11Catalog('teams'), {
      team_goals_for: {
        status: 'unavailable',
        reason: 'Fonte non disponibile in questa stagione.',
      },
      team_goals_against: {
        status: 'unavailable',
        reason: 'Fonte non disponibile in questa stagione.',
      },
    });

    renderWithTheme(
      <App11MetricCatalog
        area="teams"
        metrics={metrics}
        seasonLabel="2025/26"
        search=""
        onSearchChange={onSearchChange}
        onSelectMetric={onSelectMetric}
        copy={metricCopy}
      />,
    );

    expect(screen.getByText('Statistiche squadre')).toBeTruthy();
    expect(screen.getByText('Altre statistiche non disponibili')).toBeTruthy();
    expect(screen.queryByText('Gol fatti')).toBeNull();

    fireEvent.press(screen.getByTestId('league.statistics.app11.catalog.unavailable.toggle'));
    const unavailableMetric = screen.getByTestId(
      'league.statistics.app11.catalog.metric.team_goals_for',
    );
    expect(unavailableMetric.props.accessibilityState.disabled).toBe(true);
    fireEvent.press(unavailableMetric);
    expect(onSelectMetric).not.toHaveBeenCalled();

    fireEvent.changeText(screen.getByTestId('league.statistics.app11.catalog.search'), 'gol fatti');
    expect(onSearchChange).toHaveBeenCalledWith('gol fatti');
  });

  it('searches through localized unavailable entries across groups', () => {
    const metrics = applyApp11Availability(getApp11Catalog('teams'), {
      team_goals_for: {
        status: 'unavailable',
        reason: 'Fonte non disponibile in questa stagione.',
      },
      team_goals_against: {
        status: 'unavailable',
        reason: 'Fonte non disponibile in questa stagione.',
      },
    });
    renderWithTheme(
      <App11MetricCatalog
        area="teams"
        metrics={metrics}
        seasonLabel="2025/26"
        search="gol subiti"
        onSearchChange={jest.fn()}
        onSelectMetric={jest.fn()}
        copy={metricCopy}
      />,
    );

    expect(
      screen.getByTestId('league.statistics.app11.catalog.metric.team_goals_against'),
    ).toBeTruthy();
    expect(
      screen.queryByTestId('league.statistics.app11.catalog.metric.team_goals_for'),
    ).toBeNull();
    expect(screen.queryByTestId('league.statistics.app11.catalog.unavailable')).toBeNull();
  });

  it('expands and collapses groups when metrics are available', () => {
    const metrics = applyApp11Availability(APP11_METRIC_DEFINITIONS, {
      team_goals_for: { status: 'ready', reason: null },
      team_goals_against: { status: 'partial', reason: 'Campione parziale' },
    }).filter((metric) => metric.area === 'teams');

    renderWithTheme(
      <App11MetricCatalog
        area="teams"
        metrics={metrics}
        seasonLabel="2025/26"
        search=""
        onSearchChange={jest.fn()}
        onSelectMetric={jest.fn()}
        copy={metricCopy}
      />,
    );

    const attackToggle = screen.getByTestId('league.statistics.app11.catalog.group.attack.toggle');
    expect(
      screen.getByTestId('league.statistics.app11.catalog.metric.team_goals_for'),
    ).toBeTruthy();
    fireEvent.press(attackToggle);
    expect(
      screen.queryByTestId('league.statistics.app11.catalog.metric.team_goals_for'),
    ).toBeNull();
    fireEvent.press(attackToggle);
    expect(
      screen.getByTestId('league.statistics.app11.catalog.metric.team_goals_for'),
    ).toBeTruthy();
  });

  it('excludes uncertified goals from the public catalog and distinguishes loading from error', () => {
    const metrics = getApp11Catalog('teams');
    const onRetry = jest.fn();
    const { rerender } = renderWithTheme(
      <App11MetricCatalog
        area="teams"
        metrics={metrics}
        seasonLabel="2025/26"
        search=""
        onSearchChange={jest.fn()}
        onSelectMetric={jest.fn()}
        copy={metricCopy}
      />,
    );
    expect(screen.getByTestId('league.statistics.app11.catalog.count').props.children).toBe(0);
    expect(
      screen.queryByTestId('league.statistics.app11.catalog.metric.team_goals_for'),
    ).toBeNull();
    expect(screen.getByText('Nessuna metrica certificata disponibile.')).toBeTruthy();

    rerender(
      <ThemeProvider theme={baseTheme}>
        <App11MetricCatalog
          area="teams"
          metrics={metrics}
          seasonLabel="2025/26"
          search=""
          onSearchChange={jest.fn()}
          onSelectMetric={jest.fn()}
          loadState="loading"
          copy={metricCopy}
        />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('league.statistics.app11.catalog.loading')).toBeTruthy();
    expect(screen.queryByTestId('league.statistics.app11.catalog.empty')).toBeNull();

    rerender(
      <ThemeProvider theme={baseTheme}>
        <App11MetricCatalog
          area="teams"
          metrics={metrics}
          seasonLabel="2025/26"
          search=""
          onSearchChange={jest.fn()}
          onSelectMetric={jest.fn()}
          loadState="error"
          onRetry={onRetry}
          copy={metricCopy}
        />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('league.statistics.app11.catalog.error')).toBeTruthy();
    fireEvent.press(screen.getByTestId('league.statistics.app11.catalog.retry'));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe('App11FilterPanel', () => {
  const filters = { roleId: null, clubId: null, venue: 'all' as const, sample: 'all' as const };

  it('offers venue only for teams, and role plus historic club for players', () => {
    const onChange = jest.fn();
    const roles = [{ id: 'forward', label: 'Attaccante' }];
    const clubs = [{ id: 'club-1', label: 'Lazio' }];

    renderWithTheme(
      <App11FilterPanel
        area="teams"
        expanded
        filters={filters}
        onExpandedChange={jest.fn()}
        onChange={onChange}
        copy={filterCopy}
      />,
    );
    expect(screen.getByTestId('league.statistics.app11.filters.option.home')).toBeTruthy();
    expect(screen.queryByText('Ruolo')).toBeNull();

    renderWithTheme(
      <App11FilterPanel
        area="players"
        expanded
        filters={filters}
        roles={roles}
        clubs={clubs}
        onExpandedChange={jest.fn()}
        onChange={onChange}
        copy={filterCopy}
      />,
    );
    expect(screen.getByTestId('league.statistics.app11.filters.option.forward')).toBeTruthy();
    expect(screen.getByTestId('league.statistics.app11.filters.option.club-1')).toBeTruthy();
    expect(screen.queryByText('Sede')).toBeNull();

    fireEvent.press(screen.getByTestId('league.statistics.app11.filters.option.club-1'));
    expect(onChange).toHaveBeenLastCalledWith({ clubId: 'club-1' });
  });
});

describe('App11MetricDetailSheet', () => {
  const detail: App11MetricDetail = {
    metricId: 'player_goals',
    participantId: 'player-1',
    participantLabel: 'Giocatore A',
    profileRouteAvailable: true,
    metricTitle: 'Gol',
    measureLabel: 'Totale',
    valueLabel: '12',
    secondaryValueLabel: '0,50 per gara',
    rank: 1,
    sampleClass: 'classified',
    sampleLabel: '24 gare verificate',
    coverageLabel: '24 di 24 gare',
    formulaLabel: 'gol personali / gare con contributo',
    benchmarkLabel: '8,2 gol',
    matches: [
      {
        id: 'm1',
        fixtureId: 'fixture-1',
        navigationAllowed: true,
        matchLabel: '12 maggio',
        opponentLabel: 'Roma',
        resultLabel: '2–1',
        valueLabel: '1 gol',
      },
      {
        id: 'm2',
        fixtureId: null,
        navigationAllowed: false,
        matchLabel: '5 maggio',
        opponentLabel: 'Inter',
        resultLabel: null,
        valueLabel: '0 gol',
      },
    ],
  };

  it('keeps profile and match navigation separate and exposes valid routes only', () => {
    const onProfilePress = jest.fn();
    const onMatchPress = jest.fn();
    const onDismiss = jest.fn();
    renderWithTheme(
      <App11MetricDetailSheet
        visible
        detail={detail}
        onDismiss={onDismiss}
        onProfilePress={onProfilePress}
        onMatchPress={onMatchPress}
        copy={detailCopy}
      />,
    );

    expect(screen.getByText('12')).toBeTruthy();
    expect(screen.getByText('Formula: gol personali / gare con contributo')).toBeTruthy();
    expect(screen.getByTestId('league.statistics.app11.detail.match.m1')).toBeTruthy();
    expect(screen.queryByTestId('league.statistics.app11.detail.match.m2')).toBeNull();
    fireEvent.press(screen.getByTestId('league.statistics.app11.detail.profile'));
    fireEvent.press(screen.getByTestId('league.statistics.app11.detail.match.m1'));
    fireEvent.press(screen.getByTestId('league.statistics.app11.detail.close'));
    expect(onProfilePress).toHaveBeenCalledWith('player-1');
    expect(onMatchPress).toHaveBeenCalledWith('fixture-1');
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('withholds route actions for missing or unverified identities', () => {
    const onProfilePress = jest.fn();
    const onMatchPress = jest.fn();
    renderWithTheme(
      <App11MetricDetailSheet
        visible
        detail={{
          ...detail,
          participantId: null,
          profileRouteAvailable: false,
          matches: [{ ...detail.matches[0]!, navigationAllowed: false }],
        }}
        onDismiss={jest.fn()}
        onProfilePress={onProfilePress}
        onMatchPress={onMatchPress}
        copy={detailCopy}
      />,
    );

    expect(screen.queryByTestId('league.statistics.app11.detail.profile')).toBeNull();
    expect(screen.queryByTestId('league.statistics.app11.detail.match.m1')).toBeNull();
    expect(onProfilePress).not.toHaveBeenCalled();
    expect(onMatchPress).not.toHaveBeenCalled();
  });

  it('shows D-41 only for a certified player metric available in the same league and season', () => {
    const onExplorePlayersPress = jest.fn();
    const returnContext = {
      participantId: 'team-1',
      snapshotId: 'snapshot-team-goals',
      contextKey: 'team-goals:league-1:season-1',
      returnScrollOffset: 128,
    };

    renderWithTheme(
      <App11MetricDetailSheet
        visible
        detail={{ ...detail, metricId: 'team_goals_for', participantId: 'team-1' }}
        explorePlayers={{
          venue: 'all',
          sourceScope: { leagueId: 'league-1', seasonId: 'season-1' },
          sourceContextKey: 'team-goals:league-1:season-1',
          sourceSnapshotId: 'snapshot-team-goals',
          playerMetric: {
            metricId: 'player_goals',
            equivalentTo: 'team_goals_for',
            status: 'ready',
            certification: 'certified',
            scope: { leagueId: 'league-1', seasonId: 'season-1' },
          },
          returnContext,
        }}
        onDismiss={jest.fn()}
        onExplorePlayersPress={onExplorePlayersPress}
        copy={detailCopy}
      />,
    );

    fireEvent.press(screen.getByTestId('league.statistics.app11.detail.explorePlayers'));
    expect(onExplorePlayersPress).toHaveBeenCalledWith({
      metricId: 'player_goals',
      scope: { leagueId: 'league-1', seasonId: 'season-1' },
      clubId: 'team-1',
      returnContext,
    });
  });

  it.each([
    ['home venue', { venue: 'home' as const }],
    ['away venue', { venue: 'away' as const }],
    [
      'uncertified metric',
      {
        playerMetric: {
          metricId: 'player_goals' as const,
          equivalentTo: 'team_goals_for' as const,
          status: 'partial' as const,
          certification: 'uncertified' as const,
          scope: { leagueId: 'league-1', seasonId: 'season-1' },
        },
      },
    ],
    [
      'ready but uncertified metric',
      {
        playerMetric: {
          metricId: 'player_goals' as const,
          equivalentTo: 'team_goals_for' as const,
          status: 'ready' as const,
          certification: 'uncertified' as const,
          scope: { leagueId: 'league-1', seasonId: 'season-1' },
        },
      },
    ],
    [
      'different league',
      {
        playerMetric: {
          metricId: 'player_goals' as const,
          equivalentTo: 'team_goals_for' as const,
          status: 'ready' as const,
          certification: 'certified' as const,
          scope: { leagueId: 'league-2', seasonId: 'season-1' },
        },
      },
    ],
    [
      'different season',
      {
        playerMetric: {
          metricId: 'player_goals' as const,
          equivalentTo: 'team_goals_for' as const,
          status: 'ready' as const,
          certification: 'certified' as const,
          scope: { leagueId: 'league-1', seasonId: 'season-2' },
        },
      },
    ],
  ])('hides D-41 for %s', (_reason, overrides) => {
    const onExplorePlayersPress = jest.fn();
    const baseExplorePlayers = {
      venue: 'all' as const,
      sourceScope: { leagueId: 'league-1', seasonId: 'season-1' },
      sourceContextKey: 'team-goals:league-1:season-1',
      sourceSnapshotId: 'snapshot-team-goals',
      playerMetric: {
        metricId: 'player_goals' as const,
        equivalentTo: 'team_goals_for' as const,
        status: 'ready' as const,
        certification: 'certified' as const,
        scope: { leagueId: 'league-1', seasonId: 'season-1' },
      },
      returnContext: {
        participantId: 'team-1',
        snapshotId: 'snapshot-team-goals',
        contextKey: 'team-goals:league-1:season-1',
        returnScrollOffset: 128,
      },
    };

    renderWithTheme(
      <App11MetricDetailSheet
        visible
        detail={{ ...detail, metricId: 'team_goals_for', participantId: 'team-1' }}
        explorePlayers={{ ...baseExplorePlayers, ...overrides }}
        onDismiss={jest.fn()}
        onExplorePlayersPress={onExplorePlayersPress}
        copy={detailCopy}
      />,
    );

    expect(screen.queryByTestId('league.statistics.app11.detail.explorePlayers')).toBeNull();
    expect(onExplorePlayersPress).not.toHaveBeenCalled();
  });

  it('hides D-41 when the return context belongs to a different source view', () => {
    renderWithTheme(
      <App11MetricDetailSheet
        visible
        detail={{ ...detail, metricId: 'team_goals_for', participantId: 'team-1' }}
        explorePlayers={{
          venue: 'all',
          sourceScope: { leagueId: 'league-1', seasonId: 'season-1' },
          sourceContextKey: 'team-goals:league-1:season-1',
          sourceSnapshotId: 'snapshot-team-goals',
          playerMetric: {
            metricId: 'player_goals',
            equivalentTo: 'team_goals_for',
            status: 'ready',
            certification: 'certified',
            scope: { leagueId: 'league-1', seasonId: 'season-1' },
          },
          returnContext: {
            participantId: 'team-1',
            snapshotId: 'snapshot-team-goals',
            contextKey: 'team-goals:league-1:season-2',
            returnScrollOffset: 128,
          },
        }}
        onDismiss={jest.fn()}
        onExplorePlayersPress={jest.fn()}
        copy={detailCopy}
      />,
    );

    expect(screen.queryByTestId('league.statistics.app11.detail.explorePlayers')).toBeNull();
  });

  it('hides D-41 when the return context belongs to a different snapshot', () => {
    renderWithTheme(
      <App11MetricDetailSheet
        visible
        detail={{ ...detail, metricId: 'team_goals_for', participantId: 'team-1' }}
        explorePlayers={{
          venue: 'all',
          sourceScope: { leagueId: 'league-1', seasonId: 'season-1' },
          sourceContextKey: 'team-goals:league-1:season-1',
          sourceSnapshotId: 'snapshot-team-goals',
          playerMetric: {
            metricId: 'player_goals',
            equivalentTo: 'team_goals_for',
            status: 'ready',
            certification: 'certified',
            scope: { leagueId: 'league-1', seasonId: 'season-1' },
          },
          returnContext: {
            participantId: 'team-1',
            snapshotId: 'stale-snapshot',
            contextKey: 'team-goals:league-1:season-1',
            returnScrollOffset: 128,
          },
        }}
        onDismiss={jest.fn()}
        onExplorePlayersPress={jest.fn()}
        copy={detailCopy}
      />,
    );

    expect(screen.queryByTestId('league.statistics.app11.detail.explorePlayers')).toBeNull();
  });
});

describe('App11Leaderboard', () => {
  const rows: App11LeaderboardRow[] = [
    { id: 'a', label: 'Alpha', value: 10, rank: 1, sampleClass: 'classified' },
    { id: 'b', label: 'Beta', value: 10, rank: 1, sampleClass: 'classified' },
    { id: 'c', label: 'Gamma', value: 8, rank: 3, sampleClass: 'classified' },
    {
      id: 'p',
      label: 'Provisional player',
      value: 2,
      rank: null,
      sampleClass: 'provisional',
      sampleLabel: '2 gare verificate',
    },
  ];

  it('renders every tied podium participant and keeps provisional rows unranked', () => {
    const onItemPress = jest.fn();
    renderWithTheme(
      <App11Leaderboard
        title="Gol fatti"
        measureLabel="Totale"
        rows={rows}
        podium={[
          { rank: 1, participants: rows.slice(0, 2) },
          { rank: 3, participants: rows.slice(2, 3) },
        ]}
        availability="partial"
        availabilityReason="Copertura incompleta"
        coverageLabel="18 di 20 squadre"
        populationSummary="3 classificate · 2 sotto soglia · 1 non valutabile"
        onItemPress={onItemPress}
        copy={leaderboardCopy}
      />,
    );

    expect(screen.getByTestId('league.statistics.app11.leaderboard.podium.item.a')).toBeTruthy();
    expect(screen.getByTestId('league.statistics.app11.leaderboard.podium.item.b')).toBeTruthy();
    expect(screen.getByTestId('league.statistics.app11.leaderboard.podium.rank.3')).toBeTruthy();
    expect(screen.getByText('Podio parziale')).toBeTruthy();
    expect(
      screen.getByTestId('league.statistics.app11.leaderboard.populationSummary'),
    ).toBeTruthy();
    expect(screen.getByText('3 classificate · 2 sotto soglia · 1 non valutabile')).toBeTruthy();
    expect(
      screen.getByTestId('league.statistics.app11.leaderboard.row.p').props.accessibilityLabel,
    ).toContain('Provisional player, 2, Provvisorio, 2 gare verificate');
    expect(screen.getByText('—')).toBeTruthy();

    fireEvent.press(screen.getByTestId('league.statistics.app11.leaderboard.podium.item.b'));
    expect(onItemPress).toHaveBeenCalledWith(rows[1]);
  });

  it('exposes an explicit all-zero podium suppression state', () => {
    renderWithTheme(
      <App11Leaderboard
        title="Gol"
        measureLabel="Totale"
        rows={[]}
        podium={[]}
        availability="ready"
        allValuesZero
        onItemPress={jest.fn()}
        copy={leaderboardCopy}
      />,
    );

    expect(screen.getByTestId('league.statistics.app11.leaderboard.podiumSuppressed')).toBeTruthy();
  });

  it('shows observed values without ranking or comparative bars when totals are not comparable', () => {
    const partialRow: App11LeaderboardRow = {
      id: 'partial-total',
      label: 'Squadra A',
      value: 36,
      rank: null,
      sampleClass: 'provisional',
      sampleLabel: '3 di 4 partite osservate',
    };
    renderWithTheme(
      <App11Leaderboard
        title="Gol fatti"
        measureLabel="Totale parziale"
        rows={[partialRow]}
        podium={[{ rank: 1, participants: [partialRow] }]}
        availability="partial"
        comparable={false}
        availabilityReason="La copertura incompleta non consente una posizione comparabile."
        barScale={{ minimum: 0, maximum: 36, direction: 'desc' }}
        onItemPress={jest.fn()}
        copy={leaderboardCopy}
      />,
    );

    expect(
      screen.getByTestId('league.statistics.app11.leaderboard.row.partial-total').props
        .accessibilityLabel,
    ).toContain('Squadra A, 36, Provvisorio');
    expect(screen.queryByTestId('league.statistics.app11.leaderboard.podium')).toBeNull();
    expect(
      screen.queryByTestId('league.statistics.app11.leaderboard.row.partial-total.bar'),
    ).toBeNull();
    expect(screen.getByText('36')).toBeTruthy();
  });

  it('exposes snapshot sample counts and notifies the selected bucket without reranking locally', () => {
    const onSampleFilterChange = jest.fn();
    renderWithTheme(
      <App11Leaderboard
        title="Gol fatti"
        measureLabel="Totale"
        rows={rows}
        podium={[]}
        availability="ready"
        sampleFilter="classified"
        sampleCounts={{ all: 12, classified: 8, provisional: 4 }}
        onSampleFilterChange={onSampleFilterChange}
        onItemPress={jest.fn()}
        copy={leaderboardCopy}
      />,
    );

    const classified = screen.getByTestId(
      'league.statistics.app11.leaderboard.sampleFilter.classified',
    );
    expect(classified.props.accessibilityState.selected).toBe(true);
    expect(screen.getByText('Classificati · 8')).toBeTruthy();
    fireEvent.press(
      screen.getByTestId('league.statistics.app11.leaderboard.sampleFilter.provisional'),
    );
    expect(onSampleFilterChange).toHaveBeenCalledWith('provisional');
  });

  it('keeps global rank visible when searching within the leaderboard', () => {
    const onSearchChange = jest.fn();
    const searchedRow: App11LeaderboardRow = {
      id: 'rank-47',
      label: 'Player 47',
      value: 3,
      rank: 47,
      sampleClass: 'classified',
    };
    renderWithTheme(
      <App11Leaderboard
        title="Gol"
        measureLabel="Totale"
        rows={[searchedRow]}
        podium={[]}
        availability="ready"
        searchValue="player 47"
        onSearchChange={onSearchChange}
        onItemPress={jest.fn()}
        copy={leaderboardCopy}
      />,
    );

    expect(
      screen.getByTestId('league.statistics.app11.leaderboard.row.rank-47').props
        .accessibilityLabel,
    ).toContain('Posizione 47 Player 47');
    fireEvent.changeText(
      screen.getByTestId('league.statistics.app11.leaderboard.search'),
      'player 47',
    );
    expect(onSearchChange).toHaveBeenCalledWith('player 47');
  });
});
