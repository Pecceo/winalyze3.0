import React from 'react';

import { MatchHeaderContent } from './MatchHeaderContent';
import { useMatchHeaderModel } from './useMatchHeaderModel';

export function MatchHeader() {
  const model = useMatchHeaderModel();

  if (!model) return null;

  return <MatchHeaderContent model={model} />;
}
