import { Stack } from 'expo-router';
import React from 'react';

import { useAppTheme } from '@/core/theme';

export default function AccountLayout(): React.ReactElement {
  const theme = useAppTheme();
  return (
    <Stack
      screenOptions={{
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: theme.colors.background },
        headerShown: false,
      }}
    />
  );
}
