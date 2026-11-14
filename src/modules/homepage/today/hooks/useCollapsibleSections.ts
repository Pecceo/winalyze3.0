import { useCallback, useMemo, useState } from 'react';

type Preferences = Record<string, Record<string, Record<string, boolean>>>;

function collapsedFor(preferences: Preferences, day: string, filter: string, id: string, initiallyOpen?: ReadonlySet<string>) {
  const dayPrefs = preferences[day];
  const local = dayPrefs?.[filter]?.[id];
  if (local !== undefined) return local;
  const base = dayPrefs?.all?.[id];
  if (base !== undefined) return base;
  if (filter !== 'all') return false;
  return initiallyOpen ? !initiallyOpen.has(id) : false;
}

// Values are manual collapsed states. The 'all' view is the base for each day.
export function useCollapsibleSections(day = 'default', filter = 'all', initiallyOpen?: ReadonlySet<string>) {
  const [preferences, setPreferences] = useState<Preferences>({});
  const isCollapsed = useCallback((id: string) => {
    return collapsedFor(preferences, day, filter, id, initiallyOpen);
  }, [preferences, day, filter, initiallyOpen]);
  const toggleSection = useCallback((id: string) => {
    setPreferences((prev) => ({
      ...prev,
      [day]: { ...prev[day], [filter]: { ...prev[day]?.[filter], [id]: !collapsedFor(prev, day, filter, id, initiallyOpen) } },
    }));
  }, [day, filter, initiallyOpen]);
  return useMemo(() => ({ isCollapsed, toggleSection }), [isCollapsed, toggleSection]);
}
