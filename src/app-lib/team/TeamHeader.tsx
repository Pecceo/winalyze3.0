import React from 'react';

import { TeamHeaderContent } from './TeamHeaderContent';
import { useTeamHeaderModel } from './useTeamHeaderModel';

export function TeamHeader() {
  const model = useTeamHeaderModel();

  if (!model) {
    return null;
  }

  return <TeamHeaderContent model={model} />;
}
