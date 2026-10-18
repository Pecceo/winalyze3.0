import React from 'react';

import { LeagueHeaderContent } from './LeagueHeaderContent';
import { useLeagueHeaderModel } from './useLeagueHeaderModel';

export function LeagueHeader() {
  const model = useLeagueHeaderModel();

  if (!model) return null;

  return <LeagueHeaderContent model={model} />;
}
