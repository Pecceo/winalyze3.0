import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';

export default function AuthPrivacyRoute(): React.ReactElement {
  return <AuthLegalDocumentScreen documentKey="privacy" fallbackHref="/auth/register" />;
}
