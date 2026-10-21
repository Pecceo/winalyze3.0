import React from 'react';

import { AccountRoute } from '@/modules/homepage/account';
import { ProfileScreen } from '@/modules/homepage/account/screens/ProfileScreen';

export default function AccountProfileRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <ProfileScreen />
    </AccountRoute>
  );
}
