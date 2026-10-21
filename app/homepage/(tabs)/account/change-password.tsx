import React from 'react';

import { AccountRoute } from '@/modules/homepage/account';
import { ChangePasswordScreen } from '@/modules/homepage/account/screens/ChangePasswordScreen';

export default function AccountChangePasswordRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <ChangePasswordScreen />
    </AccountRoute>
  );
}
