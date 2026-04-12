// File: src/modules/homepage/winai/screens/WinAiScreen.tsx
// Descrizione: Placeholder schermata WinAI.

import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Box, Text } from '@/core/theme';

const SAFE_AREA_STYLE = { flex: 1 } as const;

export function WinAiScreen(): React.ReactElement {
  return (
    <Box flex={1} backgroundColor="transparent">
      <SafeAreaView edges={['top']} style={SAFE_AREA_STYLE}>
        <Box flex={1} alignItems="center" justifyContent="center" padding="xl">
          <Text variant="sectionTitle">WinAI</Text>
          <Text variant="bodyMuted" marginTop="sm">
            Coming soon...
          </Text>
        </Box>
      </SafeAreaView>
    </Box>
  );
}
