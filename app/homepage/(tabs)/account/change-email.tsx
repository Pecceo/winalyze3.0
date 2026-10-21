import React from 'react';

import { AccountRoute } from '@/modules/homepage/account';
import { ChangeEmailScreen } from '@/modules/homepage/account/screens/ChangeEmailScreen';

export default function AccountChangeEmailRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <ChangeEmailScreen />
    </AccountRoute>
  );
}
