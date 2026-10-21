import React from 'react';

import { AuthLegalDocumentScreen } from '@/modules/auth/components/AuthLegalDocumentScreen';

export default function AuthResponsibleGamingRoute(): React.ReactElement {
  return <AuthLegalDocumentScreen documentKey="responsibleGaming" fallbackHref="/auth/register" />;
}
