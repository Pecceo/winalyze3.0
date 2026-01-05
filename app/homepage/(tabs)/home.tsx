// File: app/homepage/home/index.tsx
// Descrizione: Route file-based per la tab "Leghe" / homepage principale.
// Responsabilità: Collegare il routing di expo-router al componente di schermata del modulo.
// Utilizzo: Caricato come screen della tab "leghe" (homepage) — mantiene il file "thin".
// Note: default export necessario per il meccanismo di routing di expo-router (eccezione alla regola no default export in src/).

// Import librerie di base
import React from 'react';

// Import componenti/moduli interni
import { HomeScreen } from '@/modules/homepage/home';

// Nome e ruolo: HomeRoute — screen sottile che delega a HomeScreen.
export default function HomeRoute() {
  return <HomeScreen />;
}

// Esportazioni: default export richiesto da expo-router. Nessun named export necessario qui.
