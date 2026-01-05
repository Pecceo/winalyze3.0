// Route: Homepage > Price (tab)
// Scopo: Thin route che delega alla screen del modulo Prezzi.
import React from 'react';

import { PriceScreen } from '@/modules/homepage/price';

export default function PriceRoute(): React.ReactElement {
  return <PriceScreen />;
}
