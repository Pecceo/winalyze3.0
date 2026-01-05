// File: src/modules/match/upcoming/compare/hooks/useCompareFilters.ts
// Descrizione: Gestione locale del filtro "filterMode" per il Compare Pre-Match.
// Responsabilità: Esporre API semplice per leggere/impostare il filtro e modellare l'oggetto filters.
// Utilizzo: Composto dentro usePreMatchCompare.

// Import librerie di base
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

// Import tipi
import type { FilterMode } from '../types/filters';

type UseCompareFiltersOptions = {
  filterMode?: { defaultValue?: FilterMode; options?: FilterMode[] };
};

// Nome e ruolo: useCompareFilters — incapsula la gestione dello stato filterMode.
// Quando viene usato: dentro usePreMatchCompare per mantenere la selezione filtro.
// Note tecniche: semplice state locale; pronto a ospitare nuovi filtri se servono.
export function useCompareFilters(options?: UseCompareFiltersOptions) {
  const filterModeOptions = options?.filterMode?.options;
  const filterModeDefaultValue = options?.filterMode?.defaultValue;

  const normalizedOptions = useMemo<FilterMode[] | null>(() => {
    if (!filterModeOptions || filterModeOptions.length === 0) return null;
    // Copia difensiva + narrowing: garantiamo che l'array contenga solo FilterMode
    // così `normalizedOptions[0]` non diventa `FilterMode | undefined`.
    return filterModeOptions.filter(Boolean);
  }, [filterModeOptions]);

  const optionsKey = normalizedOptions ? normalizedOptions.join('|') : 'none';

  const defaultMode = useMemo((): FilterMode => {
    if (normalizedOptions && normalizedOptions.length > 0) {
      if (filterModeDefaultValue && normalizedOptions.includes(filterModeDefaultValue)) {
        return filterModeDefaultValue;
      }
  return normalizedOptions[0] ?? 'tutte';
    }
    return filterModeDefaultValue ?? 'tutte';
  }, [filterModeDefaultValue, normalizedOptions]);

  const [mode, setMode] = useState<FilterMode>(defaultMode);

  const configRef = useRef({ defaultMode, optionsKey });

  useEffect(() => {
    const { defaultMode: prevDefault, optionsKey: prevKey } = configRef.current;
    const configChanged = prevDefault !== defaultMode || prevKey !== optionsKey;
    if (!configChanged) return;

    configRef.current = { defaultMode, optionsKey };
    const isModeAllowed = normalizedOptions ? normalizedOptions.includes(mode) : true;

    if (!isModeAllowed) {
      setMode(defaultMode);
      return;
    }

    if (prevDefault !== defaultMode) {
      setMode(defaultMode);
    }
  }, [defaultMode, mode, normalizedOptions, optionsKey]);

  const setFilterMode = useCallback(
    (value: FilterMode) => {
      if (normalizedOptions && !normalizedOptions.includes(value)) return;
      setMode(value);
    },
    [normalizedOptions],
  );

  const filters = useMemo(() => ({ filterMode: mode }), [mode]);

  const setFilter = useCallback(
    (key: 'filterMode', value: FilterMode) => {
      if (key === 'filterMode') setFilterMode(value);
    },
    [setFilterMode],
  );

  return { filters, setFilter, setFilterMode } as const;
}
