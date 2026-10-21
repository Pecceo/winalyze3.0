import React from 'react';

import { AccountRoute } from '@/modules/homepage/account';
import { PreferencesScreen } from '@/modules/homepage/account/screens/PreferencesScreen';

export default function AccountPreferencesRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <PreferencesScreen />
    </AccountRoute>
  );
}
