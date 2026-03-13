// File: app/team/components/TeamOverviewTab.tsx
// Descrizione: Wrapper “thin” per la tab Panoramica del Team.
// Responsabilità: Delegare la UI/logic al modulo src/modules/team/overview senza logica locale.
// Utilizzo: Importata da app/team/[id].tsx come default export.

// Import librerie di base
import React from 'react';

// Import componenti/moduli interni (percorso relativo diretto alla screen)
import type { TeamCompetitionScope } from '@/modules/team/common/competitionScope';
import { TeamOverviewTabScreen } from '@/src/modules/team/overview/screens/TeamOverviewTabScreen';

// Nome e ruolo: TeamOverviewTab — wrapper che inoltra props alla Screen del modulo.
// Quando viene usata: nella route team detail per la tab “Panoramica”.
// Note tecniche: mantiene export default per compatibilità con il legacy app/.
export default function TeamOverviewTab({
  teamId,
  teamData,
  competitionScope,
}: {
  teamId: string;
  teamData: { name?: string };
  competitionScope?: TeamCompetitionScope;
}) {
  return (
    <TeamOverviewTabScreen
      teamId={teamId}
      teamData={teamData}
      competitionScope={competitionScope}
    />
  );
}
