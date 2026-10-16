import React from 'react';

import { PlayerHeaderContent } from './PlayerHeaderContent';
import { usePlayerHeaderModel } from './usePlayerHeaderModel';

export function PlayerHeader() {
  const model = usePlayerHeaderModel();

  if (!model) return null;

  return <PlayerHeaderContent model={model} />;
}
