// File: src/modules/homepage/shared/hooks/useTabNavigation.ts
// Descrizione: Hook minimale per la gestione dello stato della tab attiva.
// Responsabilità: Esporre activeTab e setActiveTab tipizzati.
// Utilizzo: Usato da app/homepage/index.tsx e potenzialmente da altre layout/tab.

// Import librerie di base
import { useState } from 'react';

export function useTabNavigation<T extends string>(initialTab: T) {
  const [activeTab, setActiveTab] = useState<T>(initialTab);
  return { activeTab, setActiveTab } as const;
}

// Esportazione named; nessun default per coerenza con le regole del progetto
