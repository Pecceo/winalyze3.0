// File: src/modules/leagues/performance/utils/columns.ts
// Descrizione: Definizione colonne tabella Performance con chiave, label i18n e larghezza.
// Responsabilità: Esporre lista colonne in ordine visuale con label localizzate.
// Utilizzo: Usato da PerformanceTable per costruire header e mappare accesso ai campi.
// Note: Larghezza uniforme centralizzata in costante per evitare magic numbers ripetuti.

import { lp } from '../i18n/register';

// Import formatter condiviso del modulo
import { formatValue } from './format';

export type ColumnDef = {
  key: string;
  label: string;
  width: number;
  format?: (value: unknown) => string;
};

// Costanti
const COLUMN_WIDTH = 80;

// Funzione factory colonne
export function getColumns(): ColumnDef[] {
  return [
    {
      label: lp('columns.possession', 'Possesso Palla (%)'),
      key: 'avg_possession',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('percent', v),
    },
    {
      label: lp('columns.shotsFor', 'Tiri Totali Effettuati'),
      key: 'avg_shots_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsAgainst', 'Tiri Totali Subiti'),
      key: 'avg_shots_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsOnFor', 'Tiri in Porta Effettuati'),
      key: 'avg_shots_on_target_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsOnAgainst', 'Tiri in Porta Subiti'),
      key: 'avg_shots_on_target_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsOffFor', 'Tiri fuori Porta Effettuati'),
      key: 'avg_shots_off_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsOffAgainst', 'Tiri fuori Porta Subiti'),
      key: 'avg_shots_off_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsInFor', 'Tiri in Area Effettuati'),
      key: 'avg_shots_inside_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsInAgainst', 'Tiri in Area Subiti'),
      key: 'avg_shots_inside_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsOutFor', 'Tiri fuori Area Effettuati'),
      key: 'avg_shots_outside_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.shotsOutAgainst', 'Tiri fuori Area Subiti'),
      key: 'avg_shots_outside_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.blockedFor', 'Tiri Bloccati Effettuati'),
      key: 'avg_shots_blocked_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.blockedAgainst', 'Tiri Bloccati Subiti'),
      key: 'avg_shots_blocked_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.cornersFor', "Calci d'Angolo Effettuati"),
      key: 'avg_corners_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.cornersAgainst', "Calci d'Angolo Subiti"),
      key: 'avg_corners_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.foulsFor', 'Falli Effettuati'),
      key: 'avg_fouls_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.foulsAgainst', 'Falli Subiti'),
      key: 'avg_fouls_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.offsidesFor', 'Fuorigioco Effettuati'),
      key: 'avg_offsides_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.offsidesAgainst', 'Fuorigioco Subiti'),
      key: 'avg_offsides_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.savesFor', 'Parate Effettuate'),
      key: 'avg_saves_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.savesAgainst', 'Parate Subite'),
      key: 'avg_saves_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.tacklesFor', 'Contrasti Effettuati'),
      key: 'avg_tackles_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.tacklesAgainst', 'Contrasti Subiti'),
      key: 'avg_tackles_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.interceptionsFor', 'Intercetti Effettuati'),
      key: 'avg_interceptions_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.interceptionsAgainst', 'Intercetti Subiti'),
      key: 'avg_interceptions_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.yellowFor', 'Cartellini Gialli Effettuati'),
      key: 'avg_yellow_cards_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.yellowAgainst', 'Cartellini Gialli Subiti'),
      key: 'avg_yellow_cards_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.redFor', 'Cartellini Rossi Effettuati'),
      key: 'avg_red_cards_for',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
    {
      label: lp('columns.redAgainst', 'Cartellini Rossi Subiti'),
      key: 'avg_red_cards_against',
      width: COLUMN_WIDTH,
      format: (v) => formatValue('number', v),
    },
  ];
}

// Esportazioni: ColumnDef, getColumns, COLUMN_WIDTH.
