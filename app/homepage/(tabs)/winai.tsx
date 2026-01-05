// Route: Homepage > WinAI (tab)
// Scopo: Thin route che delega alla screen del modulo WinAI.
import React from 'react';

import { WinAiScreen } from '@/modules/homepage/winai';

export default function WinAiRoute(): React.ReactElement {
  return <WinAiScreen />;
}
