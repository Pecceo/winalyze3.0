// File: src/modules/player/synopsis/constants/statLabels.ts
// Descrizione: Mappa etichette umane per le metriche dei superpoteri, con fallback i18n.
// Responsabilità: Fornire label localizzabili per chiavi DB.
// Utilizzo: Usato da getSuperpowers per formattare i messaggi.

// Human-friendly labels for stats keys used in Superpowers
// Named export per project conventions
import { psy } from '../i18n/register';

const STAT_LABELS: Record<string, string> = {
  // Totals
  total_goals: 'Gol Totali',
  total_assists: 'Assist Totali',
  // Averages per match
  shots_total_avg: 'Tiri Totali',
  shots_on_target_avg: 'Tiri in Porta',
  key_passes_avg: 'Passaggi Chiave',
  successful_dribbles_avg: 'Dribbling Riusciti',
  fouls_avg: 'Falli Comessi',
  fouls_drawn_avg: 'Falli Subiti',
  tackles_avg: 'Tackle',
};

export function getStatLabel(key: string): string {
  const def = STAT_LABELS[key] ?? key;
  return psy(`stats.labels.${key}`, def);
}
