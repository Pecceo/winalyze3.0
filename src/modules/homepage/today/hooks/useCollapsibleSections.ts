// File: src/modules/homepage/today/hooks/useCollapsibleSections.ts
// Descrizione: Gestione locale di sezioni collassabili via Set di id.
// Responsabilità: Fornire API per collassare/espandere sezioni e innescare re-render.

// Import librerie di base
import { useCallback, useMemo, useState } from 'react';

export function useCollapsibleSections() {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const isCollapsed = useCallback((id: string) => collapsed.has(id), [collapsed]);

  const toggleSection = useCallback((id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  return useMemo(() => ({ isCollapsed, toggleSection }), [isCollapsed, toggleSection]);
}
