// File: app/homepage/price/index.tsx
// Descrizione: Thin route per la tab "Prezzi". Delega il rendering a `PriceScreen` del modulo `src/modules/homepage/price`.
// Responsabilità: Nessuna logica di business o fetch; solo montaggio dello screen modulare e rispetto del routing.
// Utilizzo: expo-router route "/homepage/price" (percorso canonico della schermata Prezzi).

import React from 'react';

import { PriceScreen } from '@/modules/homepage/price';

export default function PriceRoute() {
  return <PriceScreen />;
}
