import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';
import { AccountRoute } from '@/modules/homepage/account';

export default function AccountResponsibleRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <AuthLegalDocumentScreen documentKey="responsibleGaming" fallbackHref="/homepage/account" />
    </AccountRoute>
  );
}
