import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';

export default function PrivacyScreen(): React.ReactElement {
  return <AuthLegalDocumentScreen documentKey="privacy" fallbackHref="/homepage/home" />;
}
