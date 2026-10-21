import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';
import { AccountRoute } from '@/modules/homepage/account';

export default function AccountPrivacyRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <AuthLegalDocumentScreen documentKey="privacy" fallbackHref="/homepage/account" />
    </AccountRoute>
  );
}
