import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';

export default function AuthTermsRoute(): React.ReactElement {
  return <AuthLegalDocumentScreen documentKey="terms" fallbackHref="/auth/register" />;
}
