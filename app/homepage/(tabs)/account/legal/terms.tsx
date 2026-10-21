import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';
import { AccountRoute } from '@/modules/homepage/account';

export default function AccountTermsRoute(): React.ReactElement {
  return (
    <AccountRoute>
      <AuthLegalDocumentScreen documentKey="terms" fallbackHref="/homepage/account" />
    </AccountRoute>
  );
}
