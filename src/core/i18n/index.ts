// File: src/core/i18n/index.ts
// Descrizione: Integrazione i18n basata su i18next con fallback alle chiavi esistenti.
// Responsabilità: Fornire t(key) e setLocale delegando a i18next, con risorse caricate in memoria.
// Utilizzo: Importare `t` per le traduzioni e `setLocale` per cambiare lingua a runtime.

import i18next, { type i18n as I18n, t as i18nT, changeLanguage } from 'i18next';
import { useEffect, useState } from 'react';

export type Locale = 'it' | 'en' | 'de' | 'fr' | 'es' | 'pt';
export const DEFAULT_LOCALE: Locale = 'it';
let currentLocale: Locale = DEFAULT_LOCALE;

function normalizeLocale(value?: string | null): Locale | null {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase()
    .split('-')[0];

  if (
    normalized === 'it' ||
    normalized === 'en' ||
    normalized === 'de' ||
    normalized === 'fr' ||
    normalized === 'es' ||
    normalized === 'pt'
  ) {
    return normalized;
  }

  return null;
}

// Risorse esistenti mappate nel namespace "translation"
const resources: Record<Locale, { translation: Record<string, string> }> = {
  it: {
    translation: {
      // Compare
      'compare.header.title': 'Confronta Squadre',
      'compare.loading': 'Caricamento confronto...',
      'compare.error': 'Si è verificato un errore durante il caricamento dei dati',
      'compare.error.dataUnavailable': 'Dati delle squadre non disponibili',
      'compare.missingIds': 'ID squadre mancanti',
      'compare.back': 'Torna Indietro',
      'compare.crossLeagueNotice':
        'Le squadre appartengono a campionati diversi. I valori sono mostrati usando le rispettive basi dati; alcune metriche potrebbero non essere comparabili 1:1.',
      'compare.tabs.compare': 'Confronta',
      'compare.tabs.analysis': 'Analisi',
      'compare.formations.title': 'Formazioni',
      'compare.empty.generic': 'Nessun elemento disponibile.',
      'compare.disabled': 'Funzione temporaneamente disabilitata',

      // Match - Upcoming Compare
      'match.prematch.compare.loading': 'Caricamento confronto...',
      'match.prematch.compare.error.generic':
        'Si è verificato un errore durante il caricamento delle statistiche',
      'match.prematch.compare.error.timeout':
        'Timeout nel caricamento delle statistiche. Riprova più tardi.',
      'match.prematch.compare.error.unavailable': 'Servizio non disponibile',
      'match.prematch.compare.filters.all': 'Tutte',
      'match.prematch.compare.filters.last5': 'Ultime 5',
      'match.prematch.compare.filters.last10': 'Ultime 10',
      'match.prematch.compare.cards.shotsTotal': 'Tiri Totali',
      'match.prematch.compare.cards.shotsOn': 'Tiri in Porta',
      'match.prematch.compare.cards.fouls': 'Falli Commessi',
      'match.prematch.compare.cards.tackles': 'Contrasti',
      'match.prematch.compare.cards.offsides': 'Fuorigioco',
      'match.prematch.compare.cards.corners': "Calci d'Angolo",
      'match.prematch.compare.cards.yellow': 'Cartellini Gialli',
      'match.prematch.compare.cards.red': 'Cartellini Rossi',
      'match.prematch.compare.cards.saves': 'Parate',
      'match.prematch.compare.cards.possession': 'Possesso Palla',
      'match.prematch.compare.labels.for': 'Effettuati',
      'match.prematch.compare.labels.against': 'Subiti',
      'match.prematch.compare.labels.committed': 'Commessi',
      'match.prematch.compare.labels.caused': 'Provocati',
      'match.prematch.compare.labels.received': 'Ricevuti',
      'match.prematch.compare.labels.opponent': 'Avversarie',
      'match.prematch.compare.labels.made': 'Effettuate',
      'match.prematch.compare.labels.home': 'Casa',
      'match.prematch.compare.labels.away': 'Trasferta',
      'match.prematch.compare.labels.match': 'Partita',
      'match.prematch.compare.labels.possession': 'Possesso',
      'match.prematch.compare.labels.expectedValues': 'Valori Attesi',
      'match.prematch.compare.summary.title': 'Tabella Riassuntiva Valori Attesi',
      'match.prematch.compare.summary.stat': 'Statistica',
      'match.prematch.marketPicker.title': 'Scegli i mercati da visualizzare',
      'match.prematch.marketPicker.description':
        'La scelta si applica alle tab Compare e Analysis per questa sessione.',
      'match.prematch.marketPicker.classic.title': 'Mercati classici',
      'match.prematch.marketPicker.classic.subtitle': '1X2, Doppia Chance, DNB, BTTS, U/O, Combo',
      'match.prematch.marketPicker.statistics.title': 'Mercati statistici',
      'match.prematch.marketPicker.statistics.subtitle':
        'Falli, tiri, fuorigioco, corner, possesso e altre metriche',
      'match.prematch.marketPicker.waitingSelection': 'Seleziona il tipo di mercati per continuare',
      'match.prematch.marketPicker.matchUnavailable': 'Partita non disponibile',
      'match.prematch.classic.fallback.title': 'Mercati classici temporaneamente non disponibili',
      'match.prematch.classic.fallback.description':
        'Mostriamo i mercati statistici per questa visualizzazione.',

      // Match - Ball Coordinates
      'match.ballCoordinates.disabled': 'Coordinate tiri non disponibili',
      'match.ballCoordinates.disabled.subtitle':
        'La funzione è temporaneamente disabilitata per questo incontro.',
      'match.ballCoordinates.loading': 'Caricamento coordinate dei tiri...',
      'match.ballCoordinates.error.generic': 'Non è stato possibile caricare i dati dei tiri.',
      'match.ballCoordinates.error.tryAgain':
        'Riprova più tardi: i dati verranno presto aggiornati.',
      'match.ballCoordinates.tableMissing.title': 'Dati non sincronizzati',
      'match.ballCoordinates.tableMissing.subtitle':
        'Le coordinate non sono ancora disponibili per questo match. Torna più tardi.',
      'match.ballCoordinates.empty': 'Nessun tiro registrato per questa partita.',
      'match.ballCoordinates.unknown': 'Dato non disponibile',
      'match.ballCoordinates.outcome.goal': 'Gol',
      'match.ballCoordinates.outcome.save': 'Parata',
      'match.ballCoordinates.outcome.miss': 'Tiro fuori',
      'match.ballCoordinates.outcome.block': 'Tiro murato',
      'match.ballCoordinates.outcome.post': 'Palo / traversa',
      'match.ballCoordinates.outcome.assisted': 'Assistito',
      'match.ballCoordinates.situation.freeKick': 'Punizione',
      'match.ballCoordinates.situation.setPiece': 'Palla inattiva',
      'match.ballCoordinates.situation.fastBreak': 'Contropiede',
      'match.ballCoordinates.situation.corner': "Calcio d'angolo",
      'match.ballCoordinates.situation.openPlay': 'Azione manovrata',
      'match.ballCoordinates.situation.penalty': 'Rigore',
      'match.ballCoordinates.bodyPart.head': 'Testa',
      'match.ballCoordinates.bodyPart.leftFoot': 'Piede sinistro',
      'match.ballCoordinates.bodyPart.rightFoot': 'Piede destro',
      'match.ballCoordinates.bodyPart.chest': 'Petto',
      'match.ballCoordinates.bodyPart.other': 'Altro',
      'match.ballCoordinates.modal.player': 'Giocatore',
      'match.ballCoordinates.modal.team': 'Squadra',
      'match.ballCoordinates.modal.minute': 'Minuto',
      'match.ballCoordinates.modal.situation': 'Situazione',
      'match.ballCoordinates.modal.bodyPart': 'Parte del corpo',
      'match.ballCoordinates.navigator.prev': 'Tiro precedente',
      'match.ballCoordinates.navigator.next': 'Tiro successivo',
      'match.ballCoordinates.navigator.label': 'Tiro {x} di {y}',
      'match.ballCoordinates.a11y.marker': 'Tiro al minuto {m}, esito {o}',
      'match.ballCoordinates.a11y.modalOpened': 'Dettagli tiro aperti',
      'match.ballCoordinates.a11y.modalClosed': 'Dettagli tiro chiusi',

      // Match - Header
      'match.header.leagueUnknown': 'Campionato',
      'match.header.seasonLabel': 'Stagione {{season}}',
      'match.header.roundLabel': 'Giornata {{round}}',
      'match.header.penaltyShootoutAbbrev': 'DCR',
      'match.header.penaltyShootoutTitle': 'Calci di rigore',
      'match.tabs.compare': 'Confronta',
      'match.tabs.analysis': 'Analisi',
      'match.tabs.formations': 'Formazioni',
      'match.tabs.duels': 'Duelli',

      // Match - Upcoming Combined Formations
      'match.upcoming.combined.title_official': 'Formazioni ufficiali',
      'match.upcoming.combined.title_probable': 'Formazioni probabili',
      'match.upcoming.combined.hint':
        'Suggerimento: tocca un giocatore per evidenziare gli avversari vicini e vedere le statistiche correlate.',
      'match.upcoming.combined.home': 'Casa',
      'match.upcoming.combined.away': 'Ospiti',
      'match.upcoming.combined.players_home': 'Giocatori Casa',
      'match.upcoming.combined.players_away': 'Giocatori Ospiti',
      'match.upcoming.combined.loading': 'Caricamento formazioni…',
      'match.upcoming.combined.disabled': 'Funzionalità disabilitata',
      'match.upcoming.combined.empty': 'Nessun dato disponibile',
      'match.upcoming.combined.error_generic': 'Si è verificato un errore',
      'match.upcoming.combined.stats.header': 'Statistiche',
      'match.upcoming.combined.stats.fouls': 'Falli fatti',
      'match.upcoming.combined.stats.fouled': 'Falli subiti',
      'match.upcoming.combined.stats.tackles': 'Contrasti',
      'match.upcoming.combined.stats.x90_on': 'x90: On',
      'match.upcoming.combined.stats.x90_off': 'x90: Off',
      'match.upcoming.combined.x90.suffix': '(x90)',
      'match.upcoming.combined.selected.header': 'Giocatore selezionato',
      'match.upcoming.combined.nearby.fouled': 'Falli subiti giocatori vicini',
      'match.upcoming.combined.nearby.fouls': 'Falli fatti giocatori vicini',
      'match.upcoming.combined.nearby.tackles': 'Contrasti giocatori vicini',
      'match.upcoming.combined.select_player':
        'Seleziona un giocatore per visualizzare le statistiche',
      'match.upcoming.combined.predictions.header': 'Previsioni',
      'match.upcoming.combined.predictions.cta': 'Genera previsioni',
      'match.upcoming.combined.predictions.generating': 'Generazione previsioni…',
      'match.upcoming.combined.predictions.fouls_both_high':
        '{{name}} ({{playerValue}} falli/partita) potrebbe commettere diversi falli: i vicini avversari subiscono mediamente {{opponentAvg}} falli.',
      'match.upcoming.combined.predictions.fouls_player_high':
        '{{name}} ({{playerValue}} falli/partita) potrebbe trovare meno contatti: i vicini avversari subiscono solo {{opponentAvg}} falli.',
      'match.upcoming.combined.predictions.fouls_opponent_high':
        '{{name}} commette pochi falli ({{playerValue}}/partita), ma i vicini avversari subiscono molti falli ({{opponentAvg}}).',
      'match.upcoming.combined.predictions.fouled_both_high':
        '{{name}} ({{playerValue}} falli subiti/partita) potrebbe essere spesso fermato fallosamente: i vicini avversari commettono {{opponentAvg}} falli in media.',
      'match.upcoming.combined.predictions.fouled_player_high':
        '{{name}} subisce molti falli ({{playerValue}}/partita), ma i vicini avversari commettono solo {{opponentAvg}} falli.',
      'match.upcoming.combined.predictions.fouled_opponent_high':
        '{{name}} subisce pochi falli ({{playerValue}}/partita), ma i vicini avversari sono aggressivi ({{opponentAvg}} falli).',
      'match.upcoming.combined.predictions.tackles_both_high':
        '{{name}} ({{playerValue}} contrasti/partita) giocherà in una zona molto combattuta (avversari {{opponentAvg}} contrasti).',
      'match.upcoming.combined.predictions.tackles_player_high':
        '{{name}} è molto attivo nei contrasti ({{playerValue}}/partita) contro avversari meno fisici ({{opponentAvg}}).',
      'match.upcoming.combined.predictions.tackles_opponent_high':
        '{{name}} effettua pochi contrasti ({{playerValue}}/partita) contro avversari aggressivi ({{opponentAvg}}).',
      'match.upcoming.combined.player.selected_tag': '(selezionato)',

      // Wizard
      'wizard.header.title': 'Confronta Squadre',
      'wizard.step1': 'Seleziona il campionato della squadra di casa',
      'wizard.step2': 'Seleziona la squadra di casa',
      'wizard.step3': 'Seleziona il campionato della squadra in trasferta',
      'wizard.step4': 'Seleziona la squadra in trasferta',
      'wizard.step5': 'Conferma selezione',
      'wizard.loading.leagues': 'Caricamento campionati...',
      'wizard.loading.teams': 'Caricamento squadre...',
      'wizard.empty.leagues': 'Nessun campionato disponibile',
      'wizard.empty.teams': 'Nessuna squadra disponibile',
      'wizard.cta.proceed': 'Procedi',

      // Leagues
      'leagues.loading': 'Caricamento campionati...',
      'leagues.empty.title': 'Nessun campionato disponibile',
      'leagues.empty.subtitle': 'Il database è vuoto. I campionati verranno aggiunti presto.',
      'leagues.reload': 'Ricarica',

      // Leagues -> Teams
      'leagues.teams.loading': 'Caricamento squadre...',
      'leagues.teams.empty': 'Nessuna squadra trovata',
      'leagues.teams.disabled': 'Funzione temporaneamente disabilitata',

      // Search (homepage leagues)
      'leagues.search.placeholder': 'Cerca squadre, giocatori o arbitri...',
      'leagues.search.clearLabel': 'Cancella ricerca',
      'leagues.search.compareLabel': 'Confronta Squadre',
      'leagues.search.noResults': 'Nessun risultato trovato',
      'leagues.search.team': 'Squadra',
      'leagues.search.player': 'Giocatore',
      'leagues.search.referee': 'Arbitro',

      // Team Matches
      'team.matches.loading': 'Caricamento partite...',
      'team.matches.error': 'Errore nel caricamento delle partite',
      'team.matches.error.title': 'Errore',
      'team.matches.error.retry': 'Riprova',
      'team.matches.empty': 'Non ci sono partite per questa stagione',
      'team.matches.season': 'Stagione',
      'team.matches.upcoming': 'Prossime partite',
      'team.matches.empty.upcoming': 'Nessuna partita in calendario',
      'team.matches.played': 'Partite giocate',
      'team.matches.empty.played': 'Non ci sono partite concluse per ora',

      // Player statistics labels
      'player.statistics.fallback.per90ToAvg': 'Dati per90 non disponibili: mostrando media',
      'player.statistics.fields.shots_total': 'Tiri Totali',
      'player.statistics.fields.shots_on_target': 'Tiri in Porta',
      'player.statistics.fields.shots_off_target': 'Tiri fuori',
      'player.statistics.fields.key_passes': 'Passaggi chiave',
      'player.statistics.fields.accurate_passes': 'Passaggi riusciti',
      'player.statistics.fields.accurate_passes_percentage': 'Precisione passaggi',
      'player.statistics.fields.passes': 'Passaggi',
      'player.statistics.fields.passes_in_final_third': 'Passaggi terzo finale',
      'player.statistics.fields.dribble_attemps': 'Dribbling tentati',
      'player.statistics.fields.successful_dribbles': 'Dribbling riusciti',
      'player.statistics.fields.dribbled_past': 'Dribbling subiti',
      'player.statistics.fields.interceptions': 'Intercetti',
      'player.statistics.fields.tackles': 'Contrasti',
      'player.statistics.fields.tackles_won': 'Contrasti vinti',
      'player.statistics.fields.tackles_won_percentage': 'Contrasti vinti %',
      'player.statistics.fields.total_duels': 'Duelli totali',
      'player.statistics.fields.duels_won': 'Duelli vinti',
      'player.statistics.fields.duels_lost': 'Duelli persi',
      'player.statistics.fields.areals_won': 'Duelli aerei vinti',
      'player.statistics.fields.areals_lost': 'Duelli aerei persi',
      'player.statistics.fields.areals_won_percentage': 'Duelli aerei vinti %',
      'player.statistics.fields.fouls': 'Falli',
      'player.statistics.fields.fouls_drawn': 'Falli subiti',
      'player.statistics.fields.long_balls': 'Lanci lunghi',
      'player.statistics.fields.long_balls_won': 'Lanci lunghi riusciti',
      'player.statistics.fields.long_balls_percentage': 'Lanci lunghi %',
      'player.statistics.fields.backward_passes': 'Retropassaggi',
      'player.statistics.fields.possession_lost': 'Palle perse',
      'player.statistics.fields.ball_recovery': 'Palle recuperate',
      'player.statistics.fields.saves': 'Parate',
      'player.statistics.filters.home': 'Casa',
      'player.statistics.filters.away': 'Trasferta',

      // Common
      'common.vs': 'VS',
      'common.backSymbol': '<',
      'common.back': 'Indietro',
      'common.close': 'Chiudi',
      'common.unknown': 'Sconosciuto',
      'common.errorTitle': 'Errore',
      'common.retry': 'Riprova',
      'common.loading': 'Caricamento in corso...',
      'bootstrap.configuration.title': 'Errore di configurazione',
      'bootstrap.configuration.message':
        'WinAlyze non puo avviarsi perche la configurazione runtime e mancante o non valida. Correggi i valori di release e riprova.',
      'bootstrap.startup.title': 'Errore di avvio',
      'bootstrap.startup.message': 'WinAlyze non ha potuto completare l’avvio.',
      'bootstrap.retry': 'Riprova avvio',
      // Generic error messages
      'errors.network': 'Problema di connessione. Controlla la rete e riprova.',
      'errors.session': 'Sessione scaduta o non valida. Esegui nuovamente l’accesso.',
      'errors.rateLimit': 'Troppe richieste. Attendi qualche istante e riprova.',
      'errors.generic': 'Qualcosa è andato storto. Riprova più tardi.',
    },
  },
  en: {
    translation: {
      // Compare
      'compare.header.title': 'Compare Teams',
      'compare.loading': 'Loading comparison...',
      'compare.error': 'An error occurred while loading data',
      'compare.error.dataUnavailable': 'Teams data unavailable',
      'compare.missingIds': 'Missing team IDs',
      'compare.back': 'Go Back',
      'compare.crossLeagueNotice':
        'Teams belong to different leagues. Values are shown using their respective datasets; some metrics may not be directly comparable.',
      'compare.tabs.compare': 'Compare',
      'compare.tabs.analysis': 'Analysis',
      'compare.formations.title': 'Lineups',
      'compare.empty.generic': 'No items available.',
      'compare.disabled': 'Feature temporarily disabled',

      // Match - Upcoming Compare
      'match.prematch.compare.loading': 'Loading comparison...',
      'match.prematch.compare.error.generic': 'An error occurred while loading statistics',
      'match.prematch.compare.error.timeout':
        'Timeout while loading statistics. Please try again later.',
      'match.prematch.compare.error.unavailable': 'Service unavailable',
      'match.prematch.compare.filters.all': 'All',
      'match.prematch.compare.filters.last5': 'Last 5',
      'match.prematch.compare.filters.last10': 'Last 10',
      'match.prematch.compare.cards.shotsTotal': 'Total Shots',
      'match.prematch.compare.cards.shotsOn': 'Shots on Target',
      'match.prematch.compare.cards.fouls': 'Fouls Committed',
      'match.prematch.compare.cards.tackles': 'Tackles',
      'match.prematch.compare.cards.offsides': 'Offsides',
      'match.prematch.compare.cards.corners': 'Corner Kicks',
      'match.prematch.compare.cards.yellow': 'Yellow Cards',
      'match.prematch.compare.cards.red': 'Red Cards',
      'match.prematch.compare.cards.saves': 'Saves',
      'match.prematch.compare.cards.possession': 'Ball Possession',
      'match.prematch.compare.labels.for': 'For',
      'match.prematch.compare.labels.against': 'Against',
      'match.prematch.compare.labels.committed': 'Committed',
      'match.prematch.compare.labels.caused': 'Caused',
      'match.prematch.compare.labels.received': 'Received',
      'match.prematch.compare.labels.opponent': 'Opponents',
      'match.prematch.compare.labels.made': 'Made',
      'match.prematch.compare.labels.home': 'Home',
      'match.prematch.compare.labels.away': 'Away',
      'match.prematch.compare.labels.match': 'Match',
      'match.prematch.compare.labels.possession': 'Possession',
      'match.prematch.compare.labels.expectedValues': 'Expected Values',
      'match.prematch.compare.summary.title': 'Expected Values Summary Table',
      'match.prematch.compare.summary.stat': 'Statistic',
      'match.prematch.marketPicker.title': 'Choose which markets to view',
      'match.prematch.marketPicker.description':
        'This selection applies to the Compare and Analysis tabs for this session.',
      'match.prematch.marketPicker.classic.title': 'Classic markets',
      'match.prematch.marketPicker.classic.subtitle': '1X2, Double Chance, DNB, BTTS, O/U, Combo',
      'match.prematch.marketPicker.statistics.title': 'Statistics markets',
      'match.prematch.marketPicker.statistics.subtitle':
        'Fouls, shots, offsides, corners, possession and more',
      'match.prematch.marketPicker.waitingSelection': 'Select market type to continue',
      'match.prematch.marketPicker.matchUnavailable': 'Match not available',
      'match.prematch.classic.fallback.title': 'Classic markets are temporarily unavailable',
      'match.prematch.classic.fallback.description': 'Showing statistics markets for this view.',

      // Match - Ball Coordinates
      'match.ballCoordinates.disabled': 'Shot coordinates unavailable',
      'match.ballCoordinates.disabled.subtitle':
        'The feature is temporarily disabled for this match.',
      'match.ballCoordinates.loading': 'Loading shot coordinates...',
      'match.ballCoordinates.error.generic': 'We could not load the shot data.',
      'match.ballCoordinates.error.tryAgain': 'Please try again later while we refresh the data.',
      'match.ballCoordinates.tableMissing.title': 'Data not synced yet',
      'match.ballCoordinates.tableMissing.subtitle':
        'Shot coordinates are not available for this match yet. Come back soon.',
      'match.ballCoordinates.empty': 'No shots were recorded for this match.',
      'match.ballCoordinates.unknown': 'Not available',
      'match.ballCoordinates.outcome.goal': 'Goal',
      'match.ballCoordinates.outcome.save': 'Save',
      'match.ballCoordinates.outcome.miss': 'Missed shot',
      'match.ballCoordinates.outcome.block': 'Blocked shot',
      'match.ballCoordinates.outcome.post': 'Post / Bar',
      'match.ballCoordinates.outcome.assisted': 'Assisted',
      'match.ballCoordinates.situation.freeKick': 'Free kick',
      'match.ballCoordinates.situation.setPiece': 'Set piece',
      'match.ballCoordinates.situation.fastBreak': 'Fast break',
      'match.ballCoordinates.situation.corner': 'Corner kick',
      'match.ballCoordinates.situation.openPlay': 'Open play',
      'match.ballCoordinates.situation.penalty': 'Penalty',
      'match.ballCoordinates.bodyPart.head': 'Head',
      'match.ballCoordinates.bodyPart.leftFoot': 'Left foot',
      'match.ballCoordinates.bodyPart.rightFoot': 'Right foot',
      'match.ballCoordinates.bodyPart.chest': 'Chest',
      'match.ballCoordinates.bodyPart.other': 'Other',
      'match.ballCoordinates.modal.player': 'Player',
      'match.ballCoordinates.modal.team': 'Team',
      'match.ballCoordinates.modal.minute': 'Minute',
      'match.ballCoordinates.modal.situation': 'Situation',
      'match.ballCoordinates.modal.bodyPart': 'Body part',
      'match.ballCoordinates.navigator.prev': 'Previous shot',
      'match.ballCoordinates.navigator.next': 'Next shot',
      'match.ballCoordinates.navigator.label': 'Shot {x} of {y}',
      'match.ballCoordinates.a11y.marker': 'Shot at minute {m}, outcome {o}',
      'match.ballCoordinates.a11y.modalOpened': 'Shot details opened',
      'match.ballCoordinates.a11y.modalClosed': 'Shot details closed',

      // Match - Header
      'match.header.leagueUnknown': 'League',
      'match.header.seasonLabel': 'Season {{season}}',
      'match.header.roundLabel': 'Matchday {{round}}',
      'match.header.penaltyShootoutAbbrev': 'PSO',
      'match.header.penaltyShootoutTitle': 'Penalty shootout',
      'match.tabs.compare': 'Compare',
      'match.tabs.analysis': 'Analysis',
      'match.tabs.formations': 'Lineups',
      'match.tabs.duels': 'Duels',

      // Match - Upcoming Combined Formations
      'match.upcoming.combined.title_official': 'Official lineups',
      'match.upcoming.combined.title_probable': 'Probable lineups',
      'match.upcoming.combined.hint':
        'Tip: tap a player to highlight nearby opponents and view related stats.',
      'match.upcoming.combined.home': 'Home',
      'match.upcoming.combined.away': 'Away',
      'match.upcoming.combined.players_home': 'Home players',
      'match.upcoming.combined.players_away': 'Away players',
      'match.upcoming.combined.loading': 'Loading lineups…',
      'match.upcoming.combined.disabled': 'Feature disabled',
      'match.upcoming.combined.empty': 'No data available',
      'match.upcoming.combined.error_generic': 'An error occurred',
      'match.upcoming.combined.stats.header': 'Stats',
      'match.upcoming.combined.stats.fouls': 'Fouls committed',
      'match.upcoming.combined.stats.fouled': 'Fouls suffered',
      'match.upcoming.combined.stats.tackles': 'Tackles',
      'match.upcoming.combined.stats.x90_on': 'x90: On',
      'match.upcoming.combined.stats.x90_off': 'x90: Off',
      'match.upcoming.combined.x90.suffix': '(x90)',
      'match.upcoming.combined.selected.header': 'Selected player',
      'match.upcoming.combined.nearby.fouled': 'Fouls drawn by nearby opponents',
      'match.upcoming.combined.nearby.fouls': 'Fouls committed by nearby opponents',
      'match.upcoming.combined.nearby.tackles': 'Tackles by nearby opponents',
      'match.upcoming.combined.select_player': 'Select a player to view the stats',
      'match.upcoming.combined.predictions.header': 'Predictions',
      'match.upcoming.combined.predictions.cta': 'Generate predictions',
      'match.upcoming.combined.predictions.generating': 'Generating predictions…',
      'match.upcoming.combined.predictions.fouls_both_high':
        '{{name}} ({{playerValue}} fouls/match) may commit several fouls: nearby opponents draw on average {{opponentAvg}} fouls.',
      'match.upcoming.combined.predictions.fouls_player_high':
        '{{name}} ({{playerValue}} fouls/match) could find fewer contacts: nearby opponents draw only {{opponentAvg}} fouls.',
      'match.upcoming.combined.predictions.fouls_opponent_high':
        '{{name}} commits few fouls ({{playerValue}}/match), but nearby opponents draw many fouls ({{opponentAvg}}).',
      'match.upcoming.combined.predictions.fouled_both_high':
        '{{name}} ({{playerValue}} fouls drawn/match) may be stopped often: nearby opponents commit {{opponentAvg}} fouls on average.',
      'match.upcoming.combined.predictions.fouled_player_high':
        '{{name}} draws many fouls ({{playerValue}}/match), but nearby opponents commit only {{opponentAvg}} fouls.',
      'match.upcoming.combined.predictions.fouled_opponent_high':
        '{{name}} draws few fouls ({{playerValue}}/match), but nearby opponents are aggressive ({{opponentAvg}} fouls).',
      'match.upcoming.combined.predictions.tackles_both_high':
        '{{name}} ({{playerValue}} tackles/match) will play in a very contested zone (opponents {{opponentAvg}} tackles).',
      'match.upcoming.combined.predictions.tackles_player_high':
        '{{name}} is very active in tackles ({{playerValue}}/match) against less physical opponents ({{opponentAvg}}).',
      'match.upcoming.combined.predictions.tackles_opponent_high':
        '{{name}} makes few tackles ({{playerValue}}/match) against aggressive opponents ({{opponentAvg}}).',
      'match.upcoming.combined.player.selected_tag': '(selected)',

      // Wizard
      'wizard.header.title': 'Compare Teams',
      'wizard.step1': 'Select the home team league',
      'wizard.step2': 'Select the home team',
      'wizard.step3': 'Select the away team league',
      'wizard.step4': 'Select the away team',
      'wizard.step5': 'Confirm selection',
      'wizard.loading.leagues': 'Loading leagues...',
      'wizard.loading.teams': 'Loading teams...',
      'wizard.empty.leagues': 'No leagues available',
      'wizard.empty.teams': 'No teams available',
      'wizard.cta.proceed': 'Proceed',

      // Leagues
      'leagues.loading': 'Loading leagues...',
      'leagues.empty.title': 'No leagues available',
      'leagues.empty.subtitle': 'The database is empty. Leagues will be added soon.',
      'leagues.reload': 'Reload',

      // Leagues -> Teams
      'leagues.teams.loading': 'Loading teams...',
      'leagues.teams.empty': 'No teams found',
      'leagues.teams.disabled': 'Feature temporarily disabled',

      // Search (homepage leagues)
      'leagues.search.placeholder': 'Search teams, players or referees...',
      'leagues.search.clearLabel': 'Clear search',
      'leagues.search.compareLabel': 'Compare Teams',
      'leagues.search.noResults': 'No results found',
      'leagues.search.team': 'Team',
      'leagues.search.player': 'Player',
      'leagues.search.referee': 'Referee',

      // Team Matches
      'team.matches.loading': 'Loading matches...',
      'team.matches.error': 'Error while loading matches',
      'team.matches.error.title': 'Error',
      'team.matches.error.retry': 'Retry',
      'team.matches.empty': 'There are no matches for this season',
      'team.matches.season': 'Season',
      'team.matches.upcoming': 'Upcoming matches',
      'team.matches.empty.upcoming': 'No scheduled matches',
      'team.matches.played': 'Played matches',
      'team.matches.empty.played': 'No finished matches yet',

      // Player statistics labels
      'player.statistics.fallback.per90ToAvg': 'Per90 data not available: showing average',
      'player.statistics.fields.shots_total': 'Total Shots',
      'player.statistics.fields.shots_on_target': 'Shots on Target',
      'player.statistics.fields.shots_off_target': 'Shots off Target',
      'player.statistics.fields.key_passes': 'Key Passes',
      'player.statistics.fields.accurate_passes': 'Accurate Passes',
      'player.statistics.fields.accurate_passes_percentage': 'Pass Accuracy',
      'player.statistics.fields.passes': 'Passes',
      'player.statistics.fields.passes_in_final_third': 'Final Third Passes',
      'player.statistics.fields.dribble_attemps': 'Dribbles Attempted',
      'player.statistics.fields.successful_dribbles': 'Successful Dribbles',
      'player.statistics.fields.dribbled_past': 'Dribbled Past',
      'player.statistics.fields.interceptions': 'Interceptions',
      'player.statistics.fields.tackles': 'Tackles',
      'player.statistics.fields.tackles_won': 'Tackles Won',
      'player.statistics.fields.tackles_won_percentage': 'Tackles Won %',
      'player.statistics.fields.total_duels': 'Total Duels',
      'player.statistics.fields.duels_won': 'Duels Won',
      'player.statistics.fields.duels_lost': 'Duels Lost',
      'player.statistics.fields.areals_won': 'Aerials Won',
      'player.statistics.fields.areals_lost': 'Aerials Lost',
      'player.statistics.fields.areals_won_percentage': 'Aerials Won %',
      'player.statistics.fields.fouls': 'Fouls',
      'player.statistics.fields.fouls_drawn': 'Fouls Drawn',
      'player.statistics.fields.long_balls': 'Long Balls',
      'player.statistics.fields.long_balls_won': 'Long Balls Won',
      'player.statistics.fields.long_balls_percentage': 'Long Balls %',
      'player.statistics.fields.backward_passes': 'Back Passes',
      'player.statistics.fields.possession_lost': 'Possession Lost',
      'player.statistics.fields.ball_recovery': 'Ball Recoveries',
      'player.statistics.fields.saves': 'Saves',
      'player.statistics.filters.home': 'Home',
      'player.statistics.filters.away': 'Away',

      // Common
      'common.vs': 'VS',
      'common.backSymbol': '<',
      'common.back': 'Back',
      'common.close': 'Close',
      'common.unknown': 'Unknown',
      'common.errorTitle': 'Error',
      'common.retry': 'Retry',
      'common.loading': 'Loading...',
      'bootstrap.configuration.title': 'Configuration error',
      'bootstrap.configuration.message':
        'WinAlyze could not start because the runtime configuration is missing or invalid. Fix the release env values and retry.',
      'bootstrap.startup.title': 'Startup error',
      'bootstrap.startup.message': 'WinAlyze could not complete bootstrap.',
      'bootstrap.retry': 'Retry bootstrap',
      // Generic error messages
      'errors.network': 'Connection problem. Check your network and try again.',
      'errors.session': 'Session expired or invalid. Please sign in again.',
      'errors.rateLimit': 'Too many requests. Please wait a moment and try again.',
      'errors.generic': 'Something went wrong. Please try again later.',
    },
  },
  de: {
    translation: {
      'common.vs': 'VS',
      'match.header.penaltyShootoutAbbrev': 'PSO',
      'match.header.penaltyShootoutTitle': 'Elfmeterschießen',
      'match.tabs.compare': 'Vergleich',
      'match.tabs.analysis': 'Analyse',
      'match.tabs.formations': 'Aufstellungen',
      'match.tabs.duels': 'Duelle',
      'common.backSymbol': '<',
      'common.back': 'Zurück',
      'common.close': 'Schließen',
      'common.unknown': 'Unbekannt',
      'common.errorTitle': 'Fehler',
      'common.retry': 'Erneut versuchen',
      'common.loading': 'Wird geladen...',
      'bootstrap.configuration.title': 'Konfigurationsfehler',
      'bootstrap.configuration.message':
        'WinAlyze konnte nicht gestartet werden, weil die Laufzeitkonfiguration fehlt oder ungültig ist. Prüfe die Release-Werte und versuche es erneut.',
      'bootstrap.startup.title': 'Startfehler',
      'bootstrap.startup.message': 'WinAlyze konnte den Start nicht abschließen.',
      'bootstrap.retry': 'Start erneut versuchen',
      'common.collapsed': 'eingeklappt',
      'common.expanded': 'ausgeklappt',
      'errors.network': 'Verbindungsproblem. Prüfe dein Netzwerk und versuche es erneut.',
      'errors.session': 'Sitzung abgelaufen oder ungültig. Bitte melde dich erneut an.',
      'errors.rateLimit': 'Zu viele Anfragen. Bitte warte kurz und versuche es erneut.',
      'errors.generic': 'Etwas ist schiefgelaufen. Bitte versuche es später erneut.',
    },
  },
  fr: {
    translation: {
      'common.vs': 'VS',
      'match.header.penaltyShootoutAbbrev': 'TAB',
      'match.header.penaltyShootoutTitle': 'Tirs au but',
      'match.tabs.compare': 'Comparer',
      'match.tabs.analysis': 'Analyse',
      'match.tabs.formations': 'Compositions',
      'match.tabs.duels': 'Duels',
      'common.backSymbol': '<',
      'common.back': 'Retour',
      'common.close': 'Fermer',
      'common.unknown': 'Inconnu',
      'common.errorTitle': 'Erreur',
      'common.retry': 'Réessayer',
      'common.loading': 'Chargement...',
      'bootstrap.configuration.title': 'Erreur de configuration',
      'bootstrap.configuration.message':
        "WinAlyze n'a pas pu démarrer, car la configuration d'exécution est absente ou invalide. Corrigez les valeurs de release et réessayez.",
      'bootstrap.startup.title': 'Erreur de démarrage',
      'bootstrap.startup.message': "WinAlyze n'a pas pu terminer le démarrage.",
      'bootstrap.retry': 'Réessayer le démarrage',
      'common.collapsed': 'réduit',
      'common.expanded': 'développé',
      'errors.network': 'Problème de connexion. Vérifiez votre réseau et réessayez.',
      'errors.session': 'Session expirée ou invalide. Veuillez vous reconnecter.',
      'errors.rateLimit': 'Trop de requêtes. Veuillez patienter un instant puis réessayer.',
      'errors.generic': "Une erreur s'est produite. Veuillez réessayer plus tard.",
    },
  },
  es: {
    translation: {
      'common.vs': 'VS',
      'match.header.penaltyShootoutAbbrev': 'PEN',
      'match.header.penaltyShootoutTitle': 'Tanda de penaltis',
      'match.tabs.compare': 'Comparar',
      'match.tabs.analysis': 'Análisis',
      'match.tabs.formations': 'Alineaciones',
      'match.tabs.duels': 'Duelos',
      'common.backSymbol': '<',
      'common.back': 'Atrás',
      'common.close': 'Cerrar',
      'common.unknown': 'Desconocido',
      'common.errorTitle': 'Error',
      'common.retry': 'Reintentar',
      'common.loading': 'Cargando...',
      'bootstrap.configuration.title': 'Error de configuración',
      'bootstrap.configuration.message':
        'WinAlyze no pudo iniciarse porque falta la configuración de ejecución o no es válida. Corrige los valores de release y vuelve a intentarlo.',
      'bootstrap.startup.title': 'Error de inicio',
      'bootstrap.startup.message': 'WinAlyze no pudo completar el inicio.',
      'bootstrap.retry': 'Reintentar inicio',
      'common.collapsed': 'colapsado',
      'common.expanded': 'expandido',
      'errors.network': 'Problema de conexión. Revisa la red e inténtalo de nuevo.',
      'errors.session': 'Sesión caducada o no válida. Vuelve a iniciar sesión.',
      'errors.rateLimit': 'Demasiadas solicitudes. Espera un momento e inténtalo de nuevo.',
      'errors.generic': 'Algo salió mal. Inténtalo de nuevo más tarde.',
    },
  },
  pt: {
    translation: {
      'common.vs': 'VS',
      'match.header.penaltyShootoutAbbrev': 'PEN',
      'match.header.penaltyShootoutTitle': 'Disputa de pênaltis',
      'match.tabs.compare': 'Comparar',
      'match.tabs.analysis': 'Análise',
      'match.tabs.formations': 'Escalações',
      'match.tabs.duels': 'Duelos',
      'common.backSymbol': '<',
      'common.back': 'Voltar',
      'common.close': 'Fechar',
      'common.unknown': 'Desconhecido',
      'common.errorTitle': 'Erro',
      'common.retry': 'Tentar novamente',
      'common.loading': 'Carregando...',
      'bootstrap.configuration.title': 'Erro de configuração',
      'bootstrap.configuration.message':
        'WinAlyze nao conseguiu iniciar porque a configuracao de runtime esta ausente ou invalida. Corrija os valores de release e tente novamente.',
      'bootstrap.startup.title': 'Erro de inicializacao',
      'bootstrap.startup.message': 'WinAlyze nao conseguiu concluir a inicializacao.',
      'bootstrap.retry': 'Tentar iniciar novamente',
      'common.collapsed': 'recolhido',
      'common.expanded': 'expandido',
      'errors.network': 'Problema de conexão. Verifique a rede e tente novamente.',
      'errors.session': 'Sessão expirada ou inválida. Faça login novamente.',
      'errors.rateLimit': 'Muitas solicitações. Aguarde um momento e tente novamente.',
      'errors.generic': 'Algo deu errado. Tente novamente mais tarde.',
    },
  },
};

function ensureI18nInit(instance: I18n) {
  if (!instance.isInitialized) {
    instance.init({
      lng: currentLocale,
      fallbackLng: 'en',
      supportedLngs: ['it', 'en', 'de', 'fr', 'es', 'pt'],
      nonExplicitSupportedLngs: true,
      load: 'languageOnly',
      cleanCode: true,
      resources,
      interpolation: { escapeValue: false },
      defaultNS: 'translation',
    });
  }
}

export function setLocale(locale: Locale) {
  currentLocale = locale;
  ensureI18nInit(i18next);
  void changeLanguage(locale);
}

export function getLocale(): Locale {
  return currentLocale;
}

export function useLocale(): Locale {
  const [locale, setLocaleState] = useState<Locale>(currentLocale);

  useEffect(() => {
    ensureI18nInit(i18next);

    const handleLanguageChanged = (value: string) => {
      const nextLocale = normalizeLocale(value) ?? currentLocale;
      currentLocale = nextLocale;
      setLocaleState(nextLocale);
    };

    i18next.on('languageChanged', handleLanguageChanged);
    handleLanguageChanged(i18next.resolvedLanguage ?? i18next.language ?? currentLocale);

    return () => {
      i18next.off('languageChanged', handleLanguageChanged);
    };
  }, []);

  return locale;
}

export function t(key: string, fallback?: string, params?: Record<string, unknown>): string {
  ensureI18nInit(i18next);
  return i18nT(key, { defaultValue: fallback ?? key, ...(params ?? {}) }) as string;
}
