import { useMemo } from 'react';

import { useAppTheme } from '@/core/theme';

// Account-only material, derived from the approved navy mockups; shared screens
// and the user's device theme keep the central theme contract.
export function useAccountTheme() {
  const theme = useAppTheme();
  return useMemo(
    () =>
      theme.colors.background === '#0B0C10'
        ? {
            ...theme,
            colors: {
              ...theme.colors,
              background: '#04111B',
              surface: '#091F2D',
              surfaceAlt: '#071923',
              border: '#193849',
              textMuted: '#92AAB9',
              textSecondary: '#A9C0CF',
            },
          }
        : theme,
    [theme],
  );
}
