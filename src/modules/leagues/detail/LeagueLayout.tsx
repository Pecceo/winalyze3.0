// File: src/modules/leagues/detail/LeagueLayout.tsx
// Descrizione: Shell/layout di dominio per le pagine League. Ospita header/tabbar e rende le sotto-route.
// Responsabilità: Incapsulare UI/UX comune del dominio leagues; attualmente scheletro minimale.
// Utilizzo: montato da app/league/[id]/_layout.tsx

import React from 'react';

export interface LeagueLayoutProps {
  leagueId: string;
  children: React.ReactNode;
}

export function LeagueLayout({ leagueId, children }: LeagueLayoutProps): React.ReactElement {
  // TODO: in futuro inserire header della lega, tabbar di dominio, ecc.
  // Per ora, scheletro minimale: restituisce i children senza modifiche.
  void leagueId; // silenzia warning finché non usato
  return <>{children}</>;
}
