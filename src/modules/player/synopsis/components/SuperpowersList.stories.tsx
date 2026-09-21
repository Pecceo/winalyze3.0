import React from 'react';

import { SuperpowersList } from './SuperpowersList';

export const meta = { title: 'Player/Synopsis/SuperpowersList' };

export const Filled = () => (
  <SuperpowersList
    items={[
      {
        metricKey: 'total_goals',
        statLabel: 'Gol',
        leagueRank: 2,
        leagueName: 'Serie A',
        euroRank: 8,
      },
      {
        metricKey: 'key_passes_avg',
        statLabel: 'Passaggi Chiave',
        leagueRank: 5,
        leagueName: 'Serie A',
        euroRank: null,
      },
      {
        metricKey: 'successful_dribbles_avg',
        statLabel: 'Dribbling Riusciti',
        leagueRank: 9,
        leagueName: 'Serie A',
        euroRank: null,
      },
    ]}
  />
);

export const Empty = () => <SuperpowersList items={[]} />;
export const Error = () => <SuperpowersList items={[]} error onRetry={() => {}} />;
