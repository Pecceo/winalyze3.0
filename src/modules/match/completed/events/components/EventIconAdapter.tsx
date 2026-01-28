// File: src/modules/match/completed/events/components/EventIconAdapter.tsx
// Descrizione: Adapter temporaneo per esporre EventIcon dal layer shared al modulo events.
// Responsabilità: Incapsulare l'import da shared in un unico punto per facilitare futuri refactor.
// Utilizzo: Usato dai componenti del modulo (es. EventRow, VarRow) per mostrare l'icona evento.

// Import componenti/moduli interni
import { EventIcon as SharedEventIcon } from '@/shared/components/EventIcon';

export const EventIcon = SharedEventIcon;

// Esportazioni: re-esporta EventIcon con un nome stabile all'interno del modulo events.
