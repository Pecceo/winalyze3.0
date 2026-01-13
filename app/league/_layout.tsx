import { Stack } from 'expo-router';

import { useAppTheme } from '@/core/theme';

export default function LeagueLayout() {
  const theme = useAppTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.transparent },
        animation: 'slide_from_right',
        gestureEnabled: false,
      }}
    />
  );
}
