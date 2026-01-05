import React from 'react';

import { SuperpowersList } from './SuperpowersList';

export const meta = { title: 'Player/Synopsis/SuperpowersList' };

export const Filled = () => (
  <SuperpowersList items={[
    'Top 10 nei contrasti',
    'Secondo per passaggi chiave',
    'Tra i migliori nei duelli aerei',
  ]} />
);

export const Empty = () => <SuperpowersList items={[]} />;
export const Error = () => <SuperpowersList items={[]} error onRetry={() => {}} />;
