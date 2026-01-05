// File: src/modules/leagues/performance/components/ViewModeToggle.tsx
// Descrizione: Componente toggle per la selezione della vista (Generale/Casa/Trasferta).
// Responsabilità: Fornire UI di cambio modalità e inoltrare selezione al parent.
// Utilizzo: Incluso nella top bar di `PerformanceScreen`.

// Import librerie di base
import React from 'react';
import { StyleSheet } from 'react-native';
import { SegmentedButtons } from 'react-native-paper';

// Import stili o tema
import { tokens } from '../constants/tokens';
// Import componenti/moduli interni
import { lp } from '../i18n/register';
import type { ViewMode } from '../services/schemas';

type Props = { value: ViewMode; onChange: (m: ViewMode) => void };

// Nome e ruolo: ViewModeToggle — controllo filtro modalità statistiche.
export function ViewModeToggle({ value, onChange }: Props) {
  return (
    <SegmentedButtons
      value={value}
      onValueChange={(next) => onChange(next as ViewMode)}
      style={ui.row}
      buttons={[
        { value: 'generale', label: lp('general', 'GENERALE') },
        { value: 'casa', label: lp('home', 'CASA') },
        { value: 'trasferta', label: lp('away', 'TRASFERTA') },
      ]}
    />
  );
}

// Stili locali (tokens al posto di valori raw)
const ui = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: tokens.spacing.lg },
});

// Esportazioni: named export ViewModeToggle.
